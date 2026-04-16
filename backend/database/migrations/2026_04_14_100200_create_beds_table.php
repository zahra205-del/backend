<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('beds')) {
            return;
        }

        Schema::create('beds', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('room_id')->constrained('rooms')->cascadeOnDelete();
            $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
            $table->char('bed_letter', 1);
            $table->enum('status', ['available', 'occupied', 'maintenance', 'reserved'])->default('available')->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();

            $table->unique(['room_id', 'bed_letter']);
            $table->index(['service_id', 'status']);
            $table->index(['status', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('beds');
    }
};
