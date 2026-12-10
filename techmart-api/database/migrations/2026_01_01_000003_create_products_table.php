<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('brand', 100)->index();
            $table->string('sku', 100)->unique();
            $table->string('short_description', 255)->nullable();
            $table->text('description')->nullable();
            $table->unsignedBigInteger('price');              // dalam Rupiah
            $table->unsignedBigInteger('compare_price')->nullable(); // harga coret
            $table->unsignedInteger('stock')->default(0);
            $table->unsignedInteger('weight')->default(1000);  // gram
            $table->string('image_url')->nullable();
            $table->json('specs')->nullable();
            $table->boolean('is_featured')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['is_active', 'price']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
