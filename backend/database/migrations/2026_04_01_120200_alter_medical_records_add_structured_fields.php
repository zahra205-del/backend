<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('medical_records', function (Blueprint $table): void {
            if (! Schema::hasColumn('medical_records', 'medical_history')) {
                $table->json('medical_history')->nullable()->after('allergies');
            }

            if (! Schema::hasColumn('medical_records', 'current_treatments')) {
                $table->json('current_treatments')->nullable()->after('medical_history');
            }
        });
    }

    public function down(): void
    {
        Schema::table('medical_records', function (Blueprint $table): void {
            if (Schema::hasColumn('medical_records', 'medical_history')) {
                $table->dropColumn('medical_history');
            }

            if (Schema::hasColumn('medical_records', 'current_treatments')) {
                $table->dropColumn('current_treatments');
            }
        });
    }
};
