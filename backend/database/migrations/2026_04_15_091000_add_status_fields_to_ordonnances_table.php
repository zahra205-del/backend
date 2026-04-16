<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('ordonnances')) {
            return;
        }

        Schema::table('ordonnances', function (Blueprint $table): void {
            if (! Schema::hasColumn('ordonnances', 'status')) {
                $table->string('status', 40)->default('pending')->after('details')->index();
            }

            if (! Schema::hasColumn('ordonnances', 'validated_by')) {
                $table->foreignId('validated_by')->nullable()->after('status')->constrained('users')->nullOnDelete();
            }

            if (! Schema::hasColumn('ordonnances', 'validated_at')) {
                $table->timestamp('validated_at')->nullable()->after('validated_by');
            }

            if (! Schema::hasColumn('ordonnances', 'dispensed_at')) {
                $table->timestamp('dispensed_at')->nullable()->after('validated_at');
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('ordonnances')) {
            return;
        }

        Schema::table('ordonnances', function (Blueprint $table): void {
            $dropColumns = [];

            if (Schema::hasColumn('ordonnances', 'validated_by')) {
                $table->dropConstrainedForeignId('validated_by');
            }

            if (Schema::hasColumn('ordonnances', 'dispensed_at')) {
                $dropColumns[] = 'dispensed_at';
            }

            if (Schema::hasColumn('ordonnances', 'validated_at')) {
                $dropColumns[] = 'validated_at';
            }

            if (Schema::hasColumn('ordonnances', 'status')) {
                $dropColumns[] = 'status';
            }

            if ($dropColumns !== []) {
                $table->dropColumn($dropColumns);
            }
        });
    }
};
