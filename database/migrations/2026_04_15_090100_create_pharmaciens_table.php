<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('pharmaciens')) {
            return;
        }

        Schema::create('pharmaciens', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('numero_ordre', 80)->nullable();
            $table->string('telephone', 30)->nullable();
            $table->string('adresse', 500)->nullable();
            $table->string('pharmacie_nom', 180)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pharmaciens');
    }
};
