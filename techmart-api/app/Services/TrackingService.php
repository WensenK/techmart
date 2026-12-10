<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Simulator tracking pengiriman (mode sandbox).
 *
 * Cara kerja:
 * - Saat admin mengirim pesanan, seluruh perjalanan paket dibuat sekaligus
 *   sebagai event dengan waktu di masa depan (jeda: config tracking.step_minutes).
 * - Pelanggan hanya melihat event yang waktunya sudah lewat, jadi timeline
 *   "bergerak sendiri" tanpa cron/queue.
 * - Saat event "delivered" sudah lewat, status order otomatis menjadi delivered (lihat sync()).
 *
 * Nanti class ini bisa diganti dengan integrasi API kurir asli (Biteship/RajaOngkir)
 * tanpa mengubah frontend, karena format event-nya sama.
 */
class TrackingService
{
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

    /** Perbarui status order berdasarkan event yang sudah terjadi. Dipanggil setiap kali order dibaca. */
    public function sync(Order $order): Order
    {
        if ($order->status !== Order::STATUS_SHIPPED) {
            return $order;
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
