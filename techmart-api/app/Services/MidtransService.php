<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class MidtransService
{
    /**
     * Membuat transaksi Snap dan mengembalikan ['token' => ..., 'redirect_url' => ...].
     */
    public function createSnapTransaction(Order $order): array
    {
        $order->loadMissing('items', 'user');

        $items = $order->items->map(fn ($item) => [
            'id' => $item->product_sku,
            'price' => $item->price,
            'quantity' => $item->quantity,
            'name' => Str::limit($item->product_name, 45, ''), // Midtrans maks 50 karakter
        ])->values()->all();

        $items[] = [
            'id' => 'SHIPPING',
            'price' => $order->shipping_cost,
            'quantity' => 1,
            'name' => Str::limit('Ongkir '.$order->courier.' '.$order->courier_service, 45, ''),
        ];

        $payload = [
            'transaction_details' => [
                'order_id' => $order->order_code,
                'gross_amount' => $order->total, // harus = jumlah item_details
            ],
            'item_details' => $items,
            'customer_details' => [
                'first_name' => $order->shipping_name,
                'email' => $order->user->email,
                'phone' => $order->shipping_phone,
                'shipping_address' => [
                    'first_name' => $order->shipping_name,
                    'phone' => $order->shipping_phone,
                    'address' => $order->shipping_address,
                    'city' => $order->shipping_city,
                    'postal_code' => $order->shipping_postal_code,
                    'country_code' => 'IDN',
                ],
            ],
            'callbacks' => [
                'finish' => rtrim(config('midtrans.finish_url'), '/').'/'.$order->order_code,
            ],
            'expiry' => [
                'unit' => 'hours',
                'duration' => 24,
            ],
        ];

        $response = Http::withBasicAuth(config('midtrans.server_key'), '')
            ->acceptJson()
            ->post(config('midtrans.snap_url'), $payload);

        if ($response->failed()) {
            $message = implode(', ', (array) $response->json('error_messages', ['Gagal menghubungi Midtrans']));
            throw new RuntimeException('Midtrans: '.$message);
        }

        return [
            'token' => $response->json('token'),
            'redirect_url' => $response->json('redirect_url'),
        ];
    }

    /**
     * Mengambil status transaksi langsung dari API Midtrans.
     * Mengembalikan null jika transaksi belum dibuat (user belum memilih metode bayar).
     */
    public function fetchStatus(string $orderCode): ?array
    {
        $response = Http::withBasicAuth(config('midtrans.server_key'), '')
            ->acceptJson()
            ->get(config('midtrans.api_url').'/'.$orderCode.'/status');

        $data = $response->json();

        // Jika belum ada transaksi (404) atau respons tidak valid, anggap belum ada status
        if (! is_array($data) || ! isset($data['transaction_status'])) {
            return null;
        }

        return $data;
    }

    /**
     * Batalkan transaksi yang masih pending di Midtrans (dipakai admin).
     * Best-effort: jika transaksi belum pernah dibuat di Midtrans (404), abaikan.
     */
    public function cancelTransaction(string $orderCode): void
    {
        try {
            Http::withBasicAuth(config('midtrans.server_key'), '')
                ->acceptJson()
                ->post(config('midtrans.api_url').'/'.$orderCode.'/cancel');
        } catch (\Throwable $e) {
            report($e);
        }
    }

    /**
     * Validasi signature notifikasi dari Midtrans.
     */
    public function isValidSignature(array $payload): bool
    {
        $expected = hash('sha512',
            ($payload['order_id'] ?? '').
            ($payload['status_code'] ?? '').
            ($payload['gross_amount'] ?? '').
            config('midtrans.server_key')
        );

        return hash_equals($expected, (string) ($payload['signature_key'] ?? ''));
    }

    /**
     * Menerapkan status transaksi Midtrans ke order.
     * Dipakai oleh webhook notifikasi maupun pengecekan status manual.
     */
    public function applyStatus(Order $order, array $payload): Order
    {
        $transactionStatus = $payload['transaction_status'] ?? null;
        $fraudStatus = $payload['fraud_status'] ?? 'accept';

        $newStatus = match ($transactionStatus) {
            'capture' => $fraudStatus === 'accept' ? Order::STATUS_PAID : Order::STATUS_PENDING,
            'settlement' => Order::STATUS_PAID,
            'pending' => Order::STATUS_PENDING,
            'deny', 'failure' => Order::STATUS_FAILED,
            'expire' => Order::STATUS_EXPIRED,
            'cancel' => Order::STATUS_CANCELLED,
            default => $order->status,
        };

        // Order yang sudah lunas (paid/processing/shipped/...) tidak boleh berubah status lagi
        // karena notifikasi Midtrans yang datang terlambat/berulang.
        if ($order->isPaid() || $newStatus === $order->status) {
            return $order;
        }

        // Order yang sudah ditutup (dibatalkan admin/kedaluwarsa) tidak dibuka lagi
        $closed = [Order::STATUS_FAILED, Order::STATUS_EXPIRED, Order::STATUS_CANCELLED];
        if (in_array($order->status, $closed, true)) {
            return $order;
        }

        DB::transaction(function () use ($order, $newStatus, $payload, $closed) {
            $order->status = $newStatus;
            $order->payment_type = $payload['payment_type'] ?? $order->payment_type;
            $order->transaction_id = $payload['transaction_id'] ?? $order->transaction_id;

            if ($newStatus === Order::STATUS_PAID) {
                $order->paid_at = now();
                $method = str_replace('_', ' ', (string) $order->payment_type);
                $order->addTracking('paid', trim("Pembayaran diterima melalui {$method}").'. Pesanan menunggu diproses penjual.');
            }

            if (in_array($newStatus, $closed, true)) {
                $label = match ($newStatus) {
                    Order::STATUS_EXPIRED => 'Batas waktu pembayaran habis. Pesanan dibatalkan otomatis.',
                    Order::STATUS_CANCELLED => 'Transaksi pembayaran dibatalkan.',
                    default => 'Pembayaran gagal atau ditolak.',
                };
                if ($newStatus === Order::STATUS_CANCELLED) {
                    $order->cancelled_at = now();
                }
                $order->addTracking($newStatus === Order::STATUS_CANCELLED ? 'cancelled' : 'payment_failed', $label);
                $order->save();
                $order->restoreStock(); // kembalikan stok (sekali saja)
            }

            $order->save();
        });

        return $order->refresh();
    }
}
