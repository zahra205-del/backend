<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('admissions')) {
            return;
        }

        Schema::table('admissions', function (Blueprint $table): void {
            // Vérifier si les colonnes existent déjà
            if (!Schema::hasColumn('admissions', 'service_id')) {
                $table->foreignId('service_id')->nullable()->constrained('services')->nullableOnDelete();
            }
            if (!Schema::hasColumn('admissions', 'room_id')) {
                $table->foreignId('room_id')->nullable()->constrained('rooms')->nullableOnDelete();
            }
        });
    }

    public function down(): void
    {
        if (Schema::hasTable('admissions')) {
            Schema::table('admissions', function (Blueprint $table): void {
                if (Schema::hasColumn('admissions', 'service_id')) {
                    $table->dropForeign(['service_id']);
                    $table->dropColumn('service_id');
                }
                if (Schema::hasColumn('admissions', 'room_id')) {
                    $table->dropForeign(['room_id']);
                    $table->dropColumn('room_id');
                }
            });
        }
    }
};
