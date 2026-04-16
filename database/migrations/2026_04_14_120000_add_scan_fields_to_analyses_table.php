<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('analyses', function (Blueprint $table): void {
            $table->string('document_type')->default('analyse')->after('patient_id');
            $table->text('notes')->nullable()->after('statut');
            $table->string('scan_path')->nullable()->after('notes');
            $table->string('scan_original_name')->nullable()->after('scan_path');
            $table->string('scan_mime')->nullable()->after('scan_original_name');
            $table->foreignId('uploaded_by')->nullable()->after('scan_mime')->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('analyses', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('uploaded_by');
            $table->dropColumn([
                'document_type',
                'notes',
                'scan_path',
                'scan_original_name',
                'scan_mime',
            ]);
        });
    }
};
