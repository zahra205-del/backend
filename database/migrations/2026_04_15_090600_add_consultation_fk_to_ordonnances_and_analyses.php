<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('ordonnances')) {
            Schema::table('ordonnances', function (Blueprint $table): void {
                if (! Schema::hasColumn('ordonnances', 'consultation_id')) {
                    $table->foreignId('consultation_id')->nullable()->after('medecin_id')->constrained('consultations')->nullOnDelete();
                }
            });
        }

        if (Schema::hasTable('analyses')) {
            Schema::table('analyses', function (Blueprint $table): void {
                if (! Schema::hasColumn('analyses', 'consultation_id')) {
                    $table->foreignId('consultation_id')->nullable()->after('patient_id')->constrained('consultations')->nullOnDelete();
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('analyses') && Schema::hasColumn('analyses', 'consultation_id')) {
            Schema::table('analyses', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('consultation_id');
            });
        }

        if (Schema::hasTable('ordonnances') && Schema::hasColumn('ordonnances', 'consultation_id')) {
            Schema::table('ordonnances', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('consultation_id');
            });
        }
    }
};
