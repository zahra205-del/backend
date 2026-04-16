<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('medecins')) {
            return;
        }

        Schema::table('medecins', function (Blueprint $table): void {
            if (! Schema::hasColumn('medecins', 'numero_ordre')) {
                $table->string('numero_ordre', 80)->nullable()->after('nom');
            }

            if (! Schema::hasColumn('medecins', 'telephone')) {
                $table->string('telephone', 30)->nullable()->after('numero_ordre');
            }

            if (! Schema::hasColumn('medecins', 'adresse')) {
                $table->string('adresse', 500)->nullable()->after('telephone');
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('medecins')) {
            return;
        }

        Schema::table('medecins', function (Blueprint $table): void {
            $dropColumns = [];

            if (Schema::hasColumn('medecins', 'adresse')) {
                $dropColumns[] = 'adresse';
            }

            if (Schema::hasColumn('medecins', 'telephone')) {
                $dropColumns[] = 'telephone';
            }

            if (Schema::hasColumn('medecins', 'numero_ordre')) {
                $dropColumns[] = 'numero_ordre';
            }

            if ($dropColumns !== []) {
                $table->dropColumn($dropColumns);
            }
        });
    }
};
