<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('ordonnance_lignes')) {
            return;
        }

        Schema::table('ordonnance_lignes', function (Blueprint $table): void {
            if (! Schema::hasColumn('ordonnance_lignes', 'quantite_dispensee')) {
                $table->decimal('quantite_dispensee', 10, 2)->default(0)->after('quantite');
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('ordonnance_lignes')) {
            return;
        }

        Schema::table('ordonnance_lignes', function (Blueprint $table): void {
            if (Schema::hasColumn('ordonnance_lignes', 'quantite_dispensee')) {
                $table->dropColumn('quantite_dispensee');
            }
        });
    }
};
