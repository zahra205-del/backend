<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('patient_orientations')) {
            return;
        }

        Schema::create('patient_orientations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('patient_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('receptionist_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('doctor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('target_service', 150);
            $table->string('priority', 20)->default('normal');
            $table->string('status', 20)->default('pending');
            $table->text('orientation_notes')->nullable();
            $table->json('availability_snapshot')->nullable();
            $table->dateTime('oriented_at');
            $table->timestamps();

            $table->index(['patient_id', 'status']);
            $table->index(['target_service', 'status']);
            $table->index(['receptionist_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('patient_orientations');
    }
};
