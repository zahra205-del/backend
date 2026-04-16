<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('admission_bed_history')) {
            return;
        }

        Schema::create('admission_bed_history', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('admission_id')->constrained('admissions')->cascadeOnDelete();
            $table->foreignId('bed_id')->constrained('beds')->restrictOnDelete();
            $table->dateTime('admitted_to_bed_at');
            $table->dateTime('discharged_from_bed_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['admission_id', 'admitted_to_bed_at']);
            $table->index(['bed_id', 'admitted_to_bed_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admission_bed_history');
    }
};
