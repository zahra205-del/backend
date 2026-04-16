<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('pharmacy_products')) {
            return;
        }

        Schema::table('pharmacy_products', function (Blueprint $table): void {
            if (! Schema::hasColumn('pharmacy_products', 'batch_number')) {
                $table->string('batch_number', 120)->nullable()->after('description');
            }

            if (! Schema::hasColumn('pharmacy_products', 'expiration_date')) {
                $table->date('expiration_date')->nullable()->after('batch_number');
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('pharmacy_products')) {
            return;
        }

        Schema::table('pharmacy_products', function (Blueprint $table): void {
            $dropColumns = [];

            if (Schema::hasColumn('pharmacy_products', 'expiration_date')) {
                $dropColumns[] = 'expiration_date';
            }

            if (Schema::hasColumn('pharmacy_products', 'batch_number')) {
                $dropColumns[] = 'batch_number';
            }

            if ($dropColumns !== []) {
                $table->dropColumn($dropColumns);
            }
        });
    }
};
