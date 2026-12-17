<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_images', function (Blueprint $table) {
            $table->string('name', 60)->primary();
            $table->string('mime', 30);
            $table->timestamp('created_at')->useCurrent();
        });

        // binary() milik Laravel hanya BLOB (64 KB), sedangkan foto bisa sampai 2 MB
        DB::statement('ALTER TABLE product_images ADD data MEDIUMBLOB NOT NULL');
    }

    public function down(): void
    {
        Schema::dropIfExists('product_images');
    }
};
