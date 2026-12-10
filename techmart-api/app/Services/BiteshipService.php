<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Klien API Biteship (https://biteship.com/id/docs).
 * Dipakai untuk: cek ongkir, membuat order pengiriman, dan mengambil status tracking.
 */
class BiteshipService
{
    public function enabled(): bool
    {
        return filled(config('biteship.api_key'));
    }

    /** Key testing diawali "biteship_test." */
    public function isTestMode(): bool
    {
        return str_starts_with((string) config('biteship.api_key'), 'biteship_test.');
    }

    /**
     * Cari kecamatan/kota untuk isian alamat (Biteship Maps API, GET /v1/maps/areas).
     * Hasil disimpan 1 hari per kata kunci, karena data wilayah jarang berubah.
     *
     * @return array<int, array{id: string, label: string, district: ?string, city: ?string, province: ?string, postal_code: string}>
     */
    public function searchAreas(string $input): array
    {
        $input = Str::of($input)->squish()->limit(60, '')->toString();
        $cacheKey = 'biteship:areas:'.md5(Str::lower($input));

        return Cache::remember($cacheKey, now()->addDay(), function () use ($input) {
            $response = $this->send(fn (PendingRequest $http) => $http->get('/maps/areas', [
                'countries' => 'ID',
                'input' => $input,
                'type' => 'single',
            ]));

            if ($response->failed()) {
                throw ValidationException::withMessages([
                    'q' => 'Pencarian wilayah sedang bermasalah. '.$this->errorText($response),
                ]);
            }

            return collect($response->json('areas', []))
                ->filter(fn ($a) => ! empty($a['id']) && ! empty($a['postal_code']))
                ->map(fn ($a) => [
                    'id' => (string) $a['id'],
                    'label' => (string) ($a['name'] ?? ''),
                    'district' => $a['administrative_division_level_3_name'] ?? null,
                    'city' => $a['administrative_division_level_2_name'] ?? null,
                    'province' => $a['administrative_division_level_1_name'] ?? null,
                    'postal_code' => str_pad((string) $a['postal_code'], 5, '0', STR_PAD_LEFT),
                ])
                ->values()
                ->all();
        });
    }

    /**
     * Ongkir dari gudang ke tujuan. Pakai ID area Biteship bila ada (lebih tepat), selain itu kode pos.
     * Hasil disimpan 15 menit supaya checkout memakai harga yang sama dengan yang dilihat pembeli.
     *
     * @param  array<int, array{name: string, value: int, quantity: int, weight: int}>  $items
     * @return array<int, array<string, mixed>>
     */
    public function rates(string $destinationPostalCode, array $items, ?string $destinationAreaId = null): array
    {
        $payload = [
            'origin_postal_code' => (int) config('biteship.origin.postal_code'),
            'couriers' => config('biteship.couriers'),
            'items' => $items,
        ];

        if ($destinationAreaId) {
            $payload['destination_area_id'] = $destinationAreaId;
        } else {
            $payload['destination_postal_code'] = (int) $destinationPostalCode;
        }

        $cacheKey = 'biteship:rates:'.md5(json_encode($payload));

        return Cache::remember($cacheKey, now()->addMinutes(15), function () use ($payload) {
            $response = $this->send(fn (PendingRequest $http) => $http->post('/rates/couriers', $payload));

            if ($response->failed()) {
                throw ValidationException::withMessages([
                    'shipping_postal_code' => 'Ongkir tidak bisa dihitung untuk kode pos ini. '.$this->errorText($response),
                ]);
            }

            return collect($response->json('pricing', []))
                // Kurir instan butuh koordinat peta, tidak dipakai di checkout ini
                ->reject(fn ($p) => in_array($p['service_type'] ?? '', ['instant', 'same_day'], true))
                ->map(fn ($p) => [
                    'code' => 'bs:'.$p['courier_code'].':'.$p['type'],
                    'courier' => $p['courier_name'],
                    'service' => $p['courier_service_name'],
                    'courier_code' => $p['courier_code'],
                    'service_code' => $p['type'],
                    'etd' => $this->duration($p),
                    'cost' => (int) $p['price'],
                ])
                ->sortBy('cost')
                ->values()
                ->all();
        });
    }

    /**
     * Buat order pengiriman di Biteship. Mengembalikan respons order (id, courier.waybill_id, courier.tracking_id, status).
     */
    public function createOrder(Order $order): array
    {
        $order->loadMissing('items.product', 'user');
        $origin = config('biteship.origin');

        $payload = [
            'reference_id' => $order->order_code,
            'shipper_contact_name' => 'TechMart',
            'shipper_contact_phone' => $origin['contact_phone'],
            'origin_contact_name' => $origin['contact_name'],
            'origin_contact_phone' => $origin['contact_phone'],
            'origin_address' => $origin['address'],
            'origin_postal_code' => (int) $origin['postal_code'],
            'destination_contact_name' => $order->shipping_name,
            'destination_contact_phone' => $order->shipping_phone,
            'destination_contact_email' => $order->user?->email,
            'destination_address' => $order->shipping_address.', '.$order->shipping_city,
            'destination_postal_code' => (int) $order->shipping_postal_code,
            'destination_area_id' => $order->shipping_area_id,
            'destination_note' => $order->notes,
            'courier_company' => $order->courier_code,
            'courier_type' => $order->courier_type,
            'delivery_type' => 'now',
            'order_note' => 'Pesanan '.$order->order_code,
            'items' => $order->items->map(fn ($item) => [
                'name' => Str::limit($item->product_name, 90, ''),
                'sku' => $item->product_sku,
                'value' => (int) $item->price,
                'quantity' => (int) $item->quantity,
                'weight' => max(1, (int) ($item->product?->weight ?? 1000)),
                'category' => 'electronic',
            ])->values()->all(),
        ];

        $response = $this->send(fn (PendingRequest $http) => $http->post('/orders', array_filter($payload, fn ($v) => $v !== null)));

        if ($response->failed() || ! $response->json('id')) {
            throw ValidationException::withMessages([
                'shipping' => 'Biteship menolak order pengiriman. '.$this->errorText($response),
            ]);
        }

        return $response->json();
    }

    /**
     * Status & riwayat perjalanan paket: ['status' => ..., 'waybill_id' => ..., 'history' => [...]].
     * Pakai tracking ID bila ada; jika tidak, baca dari order Biteship.
     * Mengembalikan null bila gagal (dicoba lagi pada sinkron berikutnya).
     */
    public function tracking(?string $trackingId, ?string $orderId = null): ?array
    {
        try {
            if ($trackingId) {
                $response = $this->send(fn (PendingRequest $http) => $http->get('/trackings/'.urlencode($trackingId)));

                return $response->successful() ? $response->json() : null;
            }

            if (! $orderId) {
                return null;
            }

            $response = $this->send(fn (PendingRequest $http) => $http->get('/orders/'.urlencode($orderId)));
            if (! $response->successful()) {
                return null;
            }

            return [
                'status' => $response->json('status'),
                'waybill_id' => $response->json('courier.waybill_id'),
                'tracking_id' => $response->json('courier.tracking_id'),
                'history' => $response->json('courier.history', []),
            ];
        } catch (ValidationException) {
            return null;
        }
    }

    private function send(callable $request): Response
    {
        $http = Http::baseUrl(rtrim(config('biteship.base_url'), '/'))
            ->withHeaders(['Authorization' => config('biteship.api_key')])
            ->acceptJson()
            ->timeout(20);

        try {
            return $request($http);
        } catch (ConnectionException) {
            throw ValidationException::withMessages([
                'shipping' => 'Tidak dapat terhubung ke Biteship. Periksa koneksi internet lalu coba lagi.',
            ]);
        }
    }

    private function errorText(Response $response): string
    {
        $error = $response->json('error') ?? $response->json('message');

        return is_string($error) && $error !== '' ? "({$error})" : '(kode HTTP '.$response->status().')';
    }

    private function duration(array $pricing): string
    {
        $range = $pricing['shipment_duration_range'] ?? null;
        $unit = match ($pricing['shipment_duration_unit'] ?? 'days') {
            'hours' => 'jam',
            default => 'hari',
        };

        if (! $range) {
            return (string) ($pricing['duration'] ?? '-');
        }

        // "1 - 1" ditampilkan "1 hari", "2 - 3" menjadi "2-3 hari"
        $parts = array_map('trim', explode('-', $range));
        $text = count($parts) === 2 && $parts[0] === $parts[1] ? $parts[0] : implode('-', $parts);

        return "{$text} {$unit}";
    }
}
