<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('rooms')) {
            return;
        }

        Schema::create('rooms', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
            $table->string('room_number')->index();
            $table->integer('floor')->default(1);
            $table->enum('type', ['single', 'double', 'triple'])->default('double');
            $table->integer('max_beds')->default(2);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();

            $table->unique(['service_id', 'room_number']);
            $table->index(['service_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rooms');
    }
};
