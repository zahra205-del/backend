<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('ordonnance_lignes')) {
            return;
        }

        Schema::create('ordonnance_lignes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('ordonnance_id')->constrained('ordonnances')->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('pharmacy_products')->nullOnDelete();
            $table->string('product_label', 180)->nullable();
            $table->string('posologie', 255)->nullable();
            $table->decimal('quantite', 10, 2)->nullable();
            $table->string('duree', 120)->nullable();
            $table->text('instructions')->nullable();
            $table->timestamps();

            $table->index(['ordonnance_id']);
            $table->index(['product_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ordonnance_lignes');
    }
};
