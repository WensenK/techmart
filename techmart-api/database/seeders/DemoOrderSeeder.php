<?php

namespace Database\Seeders;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\TrackingService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Pesanan contoh untuk mencoba dashboard admin & tracking.
 * Jalankan: php artisan db:seed --class=DemoOrderSeeder
 * (tidak menghapus data yang sudah ada, tidak mengurangi stok)
 */
class DemoOrderSeeder extends Seeder
{
    public function run(TrackingService $tracking): void
    {
        $user = User::where('email', 'user@techmart.test')->first();
        $products = Product::where('is_active', true)->inRandomOrder()->limit(8)->get();

        if (! $user || $products->isEmpty()) {
            $this->command?->warn('Jalankan DatabaseSeeder dulu (akun demo & produk belum ada).');

            return;
        }

        // [status akhir, berapa hari lalu dibuat]
        $scenarios = [
            ['pending', 0], ['paid', 0], ['paid', 1], ['processing', 1],
            ['shipped', 2], ['delivered', 3], ['completed', 5], ['expired', 6],
        ];

        foreach ($scenarios as $i => [$status, $daysAgo]) {
            $product = $products[$i % $products->count()];
            $qty = random_int(1, 2);
            $subtotal = $product->price * $qty;
            $createdAt = now()->subDays($daysAgo)->subHours(random_int(1, 8));

            $order = Order::create([
                'user_id' => $user->id,
                'order_code' => 'TM-DEMO-'.strtoupper(Str::random(6)),
                'status' => Order::STATUS_PENDING,
                'subtotal' => $subtotal,
                'shipping_cost' => 20000,
                'total' => $subtotal + 20000,
                'shipping_name' => $user->name,
                'shipping_phone' => $user->phone ?? '081200000002',
                'shipping_address' => 'Jl. Contoh No. '.($i + 1).', Kel. Cempaka Putih',
                'shipping_city' => ['Bandung', 'Surabaya', 'Serang', 'Yogyakarta'][$i % 4],
                'shipping_postal_code' => '40111',
                'courier' => 'JNE',
                'courier_service' => 'Reguler',
                'stock_restored' => true, // data demo tidak memengaruhi stok
            ]);
            $order->forceFill(['created_at' => $createdAt])->save();

            $order->items()->create([
                'product_id' => $product->id,
                'product_name' => $product->name,
                'product_sku' => $product->sku,
                'price' => $product->price,
                'quantity' => $qty,
                'subtotal' => $subtotal,
            ]);
            $order->addTracking('created', 'Pesanan dibuat. Menunggu pembayaran.', null, $createdAt);

            if ($status === 'pending') {
                continue;
            }

            if ($status === 'expired') {
                $order->update(['status' => Order::STATUS_EXPIRED]);
                $order->addTracking('payment_failed', 'Batas waktu pembayaran habis. Pesanan dibatalkan otomatis.', null, $createdAt->copy()->addDay());

                continue;
            }

            $paidAt = $createdAt->copy()->addMinutes(15);
            $order->update(['status' => Order::STATUS_PAID, 'paid_at' => $paidAt, 'payment_type' => 'bank_transfer']);
            $order->addTracking('paid', 'Pembayaran diterima melalui bank transfer. Pesanan menunggu diproses penjual.', null, $paidAt);

            if ($status === 'processing') {
                $tracking->process($order);
            } elseif (in_array($status, ['shipped', 'delivered', 'completed'], true)) {
                $tracking->ship($order);
                if ($status !== 'shipped') {
                    // Lompati seluruh perjalanan sampai paket diterima
                    for ($step = 0; $step < 6 && $order->refresh()->status === Order::STATUS_SHIPPED; $step++) {
                        $tracking->advance($order);
                    }
                }
                if ($status === 'completed') {
                    $tracking->complete($order->refresh());
                }
            }
        }

        $this->command?->info('8 pesanan demo dibuat untuk user@techmart.test.');
    }
}
