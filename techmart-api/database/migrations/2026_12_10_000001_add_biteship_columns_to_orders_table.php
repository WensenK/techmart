<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Kode kurir & layanan Biteship (mis. "jne" + "reg"), terisi jika ongkir dihitung Biteship
            $table->string('courier_code', 30)->nullable()->after('courier_service');
            $table->string('courier_type', 30)->nullable()->after('courier_code');

            // "biteship" atau "simulator", ditentukan saat pesanan dikirim
            $table->string('tracking_provider', 20)->nullable()->after('tracking_number');
            $table->string('biteship_order_id', 50)->nullable()->after('tracking_provider');
            $table->string('biteship_tracking_id', 50)->nullable()->after('biteship_order_id');
            $table->string('biteship_status', 30)->nullable()->after('biteship_tracking_id');
            $table->timestamp('tracking_synced_at')->nullable()->after('biteship_status');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'courier_code', 'courier_type', 'tracking_provider', 'biteship_order_id',
                'biteship_tracking_id', 'biteship_status', 'tracking_synced_at',
            ]);
        });
    }
};
