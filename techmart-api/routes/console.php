<?php

use App\Models\Order;
use App\Models\User;
use App\Services\MidtransService;
use App\Services\TrackingService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

/*
| Sinkron status tanpa menunggu pesanan dibuka.
| Webhook Midtrans & Biteship tidak bisa menjangkau localhost, jadi status diambil (polling).
| Jalankan di terminal terpisah: php artisan schedule:work
*/
Artisan::command('orders:sync', function (MidtransService $midtrans, TrackingService $tracking) {
    // Pembayaran yang masih menunggu (Snap kedaluwarsa setelah 24 jam)
    $pending = Order::where('status', Order::STATUS_PENDING)
        ->where('created_at', '>=', now()->subHours(26))
        ->get();

    foreach ($pending as $order) {
        try {
            if ($status = $midtrans->fetchStatus($order->midtransId())) {
                $midtrans->applyStatus($order, $status);
            }
        } catch (Throwable $e) {
            report($e); // Midtrans tidak bisa dihubungi: lanjut ke pesanan berikutnya
        }
    }

    // Paket yang sedang dikirim (Biteship atau simulator)
    $shipped = Order::where('status', Order::STATUS_SHIPPED)->get();
    $shipped->each(fn (Order $order) => $tracking->sync($order));

    $this->info("Disinkronkan: {$pending->count()} pembayaran, {$shipped->count()} pengiriman.");
})->purpose('Sinkronkan status pembayaran Midtrans & tracking pengiriman');

// Dipakai saat server online menyala: isi data awal sekali saja, jangan menimpa data yang sudah ada
Artisan::command('app:seed-once', function () {
    if (User::exists()) {
        return $this->info('Data sudah ada, seeder dilewati.');
    }

    // Transaksi: kalau gagal di tengah jalan, percobaan berikutnya mulai dari kosong lagi
    return DB::transaction(fn () => $this->call('db:seed', ['--force' => true]));
})->purpose('Isi data awal jika database masih kosong');

Schedule::command('orders:sync')->everyMinute()->withoutOverlapping();
