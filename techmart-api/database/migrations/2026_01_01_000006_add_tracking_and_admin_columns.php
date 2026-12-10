<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Data pengiriman pada order
        Schema::table('orders', function (Blueprint $table) {
            $table->string('tracking_number', 50)->nullable()->unique()->after('courier_service');
            $table->timestamp('processed_at')->nullable()->after('paid_at');
            $table->timestamp('shipped_at')->nullable()->after('processed_at');
            $table->timestamp('delivered_at')->nullable()->after('shipped_at');
            $table->timestamp('completed_at')->nullable()->after('delivered_at');
            $table->timestamp('cancelled_at')->nullable()->after('completed_at');
        });

        // Riwayat/timeline pesanan + perjalanan paket
        Schema::create('order_trackings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            // created | paid | payment_failed | processing | manifested | hub_origin | in_transit
            // | hub_destination | out_for_delivery | delivered | completed | cancelled
            $table->string('code', 30);
            $table->string('description');
            $table->string('location')->nullable();
            // Event simulator dijadwalkan di masa depan dan baru tampil saat waktunya tiba
            $table->timestamp('occurred_at')->index();
            $table->timestamps();
        });

        // Path file gambar produk di storage (untuk upload dari admin)
        Schema::table('products', function (Blueprint $table) {
            $table->string('image_path')->nullable()->after('image_url');
        });
    }

    public function down(): void
    {
        Schema::table('products', fn (Blueprint $table) => $table->dropColumn('image_path'));
        Schema::dropIfExists('order_trackings');
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['tracking_number']);
            $table->dropColumn(['tracking_number', 'processed_at', 'shipped_at', 'delivered_at', 'completed_at', 'cancelled_at']);
        });
    }
};
