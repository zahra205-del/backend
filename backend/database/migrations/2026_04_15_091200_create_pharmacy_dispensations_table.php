<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('pharmacy_dispensations')) {
            return;
        }

        Schema::create('pharmacy_dispensations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('ordonnance_id')->constrained('ordonnances')->cascadeOnDelete();
            $table->foreignId('ordonnance_ligne_id')->nullable()->constrained('ordonnance_lignes')->nullOnDelete();
            $table->foreignId('product_id')->constrained('pharmacy_products')->cascadeOnDelete();
            $table->foreignId('pharmacien_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('quantity', 10, 2);
            $table->string('status', 40)->default('dispensed');
            $table->timestamp('dispensed_at')->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();

            $table->index(['ordonnance_id', 'dispensed_at']);
            $table->index(['product_id', 'dispensed_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pharmacy_dispensations');
    }
};
