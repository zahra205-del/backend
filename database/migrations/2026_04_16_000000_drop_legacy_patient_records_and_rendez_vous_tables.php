<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('patient_records');
        Schema::dropIfExists('rendez_vous');
    }

    public function down(): void
    {
        if (! Schema::hasTable('patient_records')) {
            Schema::create('patient_records', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
                $table->unsignedTinyInteger('age')->nullable();
                $table->string('groupe_sanguin', 10)->nullable();
                $table->json('allergies')->nullable();
                $table->json('maladies_chroniques')->nullable();
                $table->json('antecedents')->nullable();
                $table->json('vaccins')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('rendez_vous')) {
            Schema::create('rendez_vous', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('patient_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('medecin_id')->constrained('medecins')->cascadeOnDelete();
                $table->date('date');
                $table->time('heure');
                $table->text('motif');
                $table->string('statut')->default('En attente');
                $table->timestamps();
            });
        }
    }
};
