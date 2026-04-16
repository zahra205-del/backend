<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('analyses') || ! Schema::hasColumn('analyses', 'document_type')) {
            return;
        }

        DB::table('analyses')
            ->whereNull('document_type')
            ->orWhereNotIn('document_type', ['analyse', 'radio'])
            ->update(['document_type' => 'analyse']);
    }

    public function down(): void
    {
        // No safe backward transformation for normalized subtype values.
    }
};
