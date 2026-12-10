<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Alur pengiriman pesanan dengan dua sumber tracking:
 *
 * 1. Biteship (pesanan yang ongkirnya dihitung Biteship, kolom courier_code terisi)
 *    - Saat admin mengirim, order pengiriman dibuat di Biteship → dapat nomor resi (waybill).
 *    - sync() mengambil riwayat dari GET /v1/trackings/{id} dan menyalinnya ke order_trackings.
 *      Webhook tidak bisa menjangkau localhost, jadi status diambil (polling) saat pesanan dibuka
 *      atau oleh perintah terjadwal `orders:sync`.
 *    - Mode testing: kurir tidak menjemput paket; ubah status lewat dashboard Biteship.
 *
 * 2. Simulator (cadangan bila BITESHIP_API_KEY kosong / pesanan lama bertarif tetap)
 *    - Seluruh perjalanan dijadwalkan sebagai event masa depan (jeda: config tracking.step_minutes)
 *      dan baru tampil saat waktunya lewat.
 */
class TrackingService
{
    /** Status Biteship → kode event timeline TechMart. */
    private const BITESHIP_CODES = [
        'confirmed' => 'manifested',
        'allocated' => 'manifested',
        'picking_up' => 'pickup',
        'picked' => 'picked_up',
        'in_transit' => 'in_transit',
        'dropping_off' => 'out_for_delivery',
        'delivered' => 'delivered',
        'on_hold' => 'on_hold',
        'return_in_transit' => 'returned',
        'returned' => 'returned',
        'rejected' => 'shipping_failed',
        'courier_not_found' => 'shipping_failed',
        'cancelled' => 'shipping_failed',
        'disposed' => 'shipping_failed',
    ];

    /** Teks cadangan bila riwayat Biteship tidak berisi catatan. */
    private const BITESHIP_TEXT = [
        'manifested' => 'Order pengiriman dikonfirmasi kurir.',
        'pickup' => 'Kurir sedang menuju gudang untuk menjemput paket.',
        'picked_up' => 'Paket sudah dijemput kurir.',
        'in_transit' => 'Paket dalam perjalanan.',
        'out_for_delivery' => 'Paket sedang diantar ke alamat penerima.',
        'delivered' => 'Paket telah diterima.',
        'on_hold' => 'Pengiriman tertahan sementara.',
        'returned' => 'Paket dikembalikan ke pengirim.',
        'shipping_failed' => 'Pengiriman tidak dapat dilanjutkan.',
    ];

    public function __construct(private BiteshipService $biteship)
    {
    }

    /** Admin mulai memproses (mengemas) pesanan yang sudah dibayar. */
    public function process(Order $order): Order
    {
        if ($order->status !== Order::STATUS_PAID) {
            throw ValidationException::withMessages(['status' => 'Hanya pesanan berstatus Lunas yang bisa diproses.']);
        }

        DB::transaction(function () use ($order) {
            $order->update(['status' => Order::STATUS_PROCESSING, 'processed_at' => now()]);
            $order->addTracking('processing', 'Pesanan sedang dikemas oleh penjual.', 'Gudang TechMart, '.config('tracking.origin'));
        });

        return $order->refresh();
    }

    /** Admin menyerahkan paket ke kurir. Resi boleh dikosongkan (dibuat otomatis). */
    public function ship(Order $order, ?string $trackingNumber = null): Order
    {
        if (! in_array($order->status, [Order::STATUS_PAID, Order::STATUS_PROCESSING], true)) {
            throw ValidationException::withMessages(['status' => 'Pesanan harus berstatus Lunas/Diproses sebelum dikirim.']);
        }

        if ($order->shipping_provider === 'biteship') {
            return $this->shipWithBiteship($order);
        }

        $trackingNumber = $trackingNumber ? strtoupper(trim($trackingNumber)) : $this->generateTrackingNumber($order->courier);

        if (Order::where('tracking_number', $trackingNumber)->whereKeyNot($order->id)->exists()) {
            throw ValidationException::withMessages(['tracking_number' => 'Nomor resi sudah dipakai pesanan lain.']);
        }

        DB::transaction(function () use ($order, $trackingNumber) {
            if ($order->status === Order::STATUS_PAID) {
                $order->update(['status' => Order::STATUS_PROCESSING, 'processed_at' => now()]);
                $order->addTracking('processing', 'Pesanan sedang dikemas oleh penjual.', 'Gudang TechMart, '.config('tracking.origin'));
            }

            $order->update([
                'status' => Order::STATUS_SHIPPED,
                'tracking_number' => $trackingNumber,
                'tracking_provider' => 'simulator',
                'shipped_at' => now(),
            ]);

            $this->scheduleJourney($order);
        });

        return $order->refresh();
    }

    /** Majukan simulasi: tampilkan event berikutnya sekarang juga (untuk demo/testing). */
    public function advance(Order $order): Order
    {
        if ($order->status !== Order::STATUS_SHIPPED) {
            throw ValidationException::withMessages(['status' => 'Hanya pesanan yang sedang dikirim yang bisa dimajukan.']);
        }

        if ($order->shipping_provider === 'biteship') {
            throw ValidationException::withMessages([
                'status' => 'Pesanan ini dilacak lewat Biteship. Ubah statusnya di dashboard Biteship (mode testing), lalu muat ulang.',
            ]);
        }

        $upcoming = $order->trackings()->where('occurred_at', '>', now())->get();

        if ($upcoming->isNotEmpty()) {
            // Geser semua event mendatang maju sejauh jarak ke event terdekat, jarak antar event tetap
            $shiftSeconds = now()->diffInSeconds($upcoming->first()->occurred_at, true);

            foreach ($upcoming as $event) {
                $event->update(['occurred_at' => $event->occurred_at->copy()->subSeconds((int) ceil($shiftSeconds))]);
            }
        }

        return $this->sync($order);
    }

    /**
     * Perbarui status order berdasarkan event yang sudah terjadi. Dipanggil setiap kali order dibaca.
     * $force = true mengabaikan jeda sinkron Biteship (tombol "Muat ulang"/"Cek status").
     */
    public function sync(Order $order, bool $force = false): Order
    {
        if ($order->status !== Order::STATUS_SHIPPED) {
            return $order;
        }

        if ($order->shipping_provider === 'biteship') {
            return $this->syncBiteship($order, $force);
        }

        $delivered = $order->trackings()
            ->where('code', 'delivered')
            ->where('occurred_at', '<=', now())
            ->first();

        if ($delivered) {
            $order->update([
                'status' => Order::STATUS_DELIVERED,
                'delivered_at' => $delivered->occurred_at,
            ]);
        }

        return $order;
    }

    /** Pelanggan mengonfirmasi pesanan diterima. */
    public function complete(Order $order): Order
    {
        if ($order->status !== Order::STATUS_DELIVERED) {
            throw ValidationException::withMessages(['status' => 'Pesanan belum sampai di alamat tujuan.']);
        }

        DB::transaction(function () use ($order) {
            $order->update(['status' => Order::STATUS_COMPLETED, 'completed_at' => now()]);
            $order->addTracking('completed', 'Pesanan dikonfirmasi diterima oleh pembeli. Terima kasih telah berbelanja di TechMart!');
        });

        return $order->refresh();
    }

    private function shipWithBiteship(Order $order): Order
    {
        if (! $this->biteship->enabled()) {
            throw ValidationException::withMessages([
                'shipping' => 'BITESHIP_API_KEY belum diisi di .env backend, padahal ongkir pesanan ini dihitung Biteship.',
            ]);
        }

        // Order Biteship dibuat di luar transaksi DB: kalau Biteship menolak, pesanan tetap berstatus semula
        $result = $this->biteship->createOrder($order);
        $courier = $result['courier'] ?? [];

        DB::transaction(function () use ($order, $result, $courier) {
            if ($order->status === Order::STATUS_PAID) {
                $order->update(['status' => Order::STATUS_PROCESSING, 'processed_at' => now()]);
                $order->addTracking('processing', 'Pesanan sedang dikemas oleh penjual.', 'Gudang TechMart');
            }

            $order->update([
                'status' => Order::STATUS_SHIPPED,
                'tracking_provider' => 'biteship',
                'biteship_order_id' => $result['id'],
                'biteship_tracking_id' => $courier['tracking_id'] ?? null,
                'biteship_status' => $result['status'] ?? null,
                // Resi kurir; jika kurir belum memberi resi, pakai ID tracking Biteship sementara
                'tracking_number' => strtoupper((string) ($courier['waybill_id'] ?? $courier['tracking_id'] ?? $result['id'])),
                'shipped_at' => now(),
            ]);
        });

        return $this->sync($order->refresh(), true);
    }

    private function syncBiteship(Order $order, bool $force): Order
    {
        $interval = (int) config('biteship.sync_interval', 60);
        $recentlySynced = $order->tracking_synced_at && $order->tracking_synced_at->gt(now()->subSeconds($interval));

        if (! $order->biteship_order_id || (! $force && $recentlySynced) || ! $this->biteship->enabled()) {
            return $order;
        }

        $data = $this->biteship->tracking($order->biteship_tracking_id, $order->biteship_order_id);
        if (! $data) {
            return $order; // Biteship tidak bisa dihubungi: coba lagi di sinkron berikutnya
        }

        DB::transaction(function () use ($order, $data) {
            foreach ($data['history'] ?? [] as $event) {
                $status = Str::snake((string) ($event['status'] ?? ''));
                $code = self::BITESHIP_CODES[$status] ?? null;
                if (! $code || empty($event['updated_at'])) {
                    continue;
                }

                // Waktu dari Biteship berzona +07:00; simpan dalam zona aplikasi
                $occurredAt = Carbon::parse($event['updated_at'])->setTimezone(config('app.timezone'));

                $exists = $order->trackings()
                    ->where('code', $code)
                    ->where('occurred_at', $occurredAt)
                    ->exists();

                if (! $exists) {
                    $note = trim((string) ($event['note'] ?? ''));
                    $order->addTracking($code, Str::limit($note !== '' ? $note : self::BITESHIP_TEXT[$code], 250), null, $occurredAt);
                }
            }

            $status = Str::snake((string) ($data['status'] ?? $order->biteship_status));
            $updates = [
                'biteship_status' => $status,
                'tracking_synced_at' => now(),
            ];

            if (! $order->biteship_tracking_id && ! empty($data['tracking_id'])) {
                $updates['biteship_tracking_id'] = $data['tracking_id'];
            }

            if (! empty($data['waybill_id']) && strtoupper($data['waybill_id']) !== $order->tracking_number
                && ! Order::where('tracking_number', strtoupper($data['waybill_id']))->whereKeyNot($order->id)->exists()) {
                $updates['tracking_number'] = strtoupper($data['waybill_id']);
            }

            if ($status === 'delivered') {
                $delivered = $order->trackings()->where('code', 'delivered')->latest('occurred_at')->first();
                $updates['status'] = Order::STATUS_DELIVERED;
                $updates['delivered_at'] = $delivered?->occurred_at ?? now();
            }

            $order->update($updates);
        });

        return $order;
    }

    private function scheduleJourney(Order $order): void
    {
        $step = max(1, (int) config('tracking.step_minutes', 2));
        $origin = config('tracking.origin');
        $city = Str::title($order->shipping_city);
        $courier = $order->courier;

        $journey = [
            ['manifested', "Paket telah diserahkan ke kurir {$courier} ({$order->courier_service}).", "Gudang TechMart, {$origin}"],
            ['hub_origin', "Paket diproses di hub sortir {$courier}.", "Hub {$courier} {$origin}"],
            ['in_transit', 'Paket dalam perjalanan menuju kota tujuan.', "{$origin} → {$city}"],
            ['hub_destination', 'Paket tiba di hub kota tujuan.', "Hub {$courier} {$city}"],
            ['out_for_delivery', 'Paket sedang dibawa kurir menuju alamat penerima.', $city],
            ['delivered', "Paket telah diterima oleh {$order->shipping_name}.", $city],
        ];

        foreach ($journey as $i => [$code, $description, $location]) {
            $order->addTracking($code, $description, $location, now()->addMinutes($i * $step));
        }
    }

    private function generateTrackingNumber(string $courier): string
    {
        $prefix = substr(strtoupper(preg_replace('/[^A-Za-z]/', '', $courier)) ?: 'TM', 0, 3);

        do {
            // "SBX" menandakan resi sandbox (bukan resi kurir asli)
            $number = $prefix.'SBX'.random_int(100000000, 999999999);
        } while (Order::where('tracking_number', $number)->exists());

        return $number;
    }
}
