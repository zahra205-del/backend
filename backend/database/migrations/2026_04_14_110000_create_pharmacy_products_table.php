<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('pharmacy_products')) {
            return;
        }

        Schema::create('pharmacy_products', function (Blueprint $table): void {
            $table->id();
            $table->string('sku', 80)->unique();
            $table->string('name', 180)->index();
            $table->string('category', 120)->nullable()->index();
            $table->string('unit', 30)->default('unit');
            $table->text('description')->nullable();
            $table->decimal('current_stock', 12, 2)->default(0);
            $table->decimal('min_stock', 12, 2)->default(0);
            $table->decimal('max_stock', 12, 2)->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();

            $table->index(['is_active', 'current_stock']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pharmacy_products');
    }
};
