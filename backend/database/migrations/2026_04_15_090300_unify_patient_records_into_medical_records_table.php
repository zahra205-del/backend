<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('medical_records')) {
            return;
        }

        Schema::table('medical_records', function (Blueprint $table): void {
            if (! Schema::hasColumn('medical_records', 'age')) {
                $table->unsignedTinyInteger('age')->nullable()->after('patient_id');
            }

            if (! Schema::hasColumn('medical_records', 'groupe_sanguin')) {
                $table->string('groupe_sanguin', 10)->nullable()->after('age');
            }

            if (! Schema::hasColumn('medical_records', 'maladies_chroniques')) {
                $table->json('maladies_chroniques')->nullable()->after('allergies');
            }

            if (! Schema::hasColumn('medical_records', 'vaccins')) {
                $table->json('vaccins')->nullable()->after('maladies_chroniques');
            }
        });

        if (! Schema::hasTable('patient_records')) {
            return;
        }

        DB::table('patient_records')
            ->orderBy('id')
            ->chunkById(200, function ($rows): void {
                foreach ($rows as $row) {
                    $existing = DB::table('medical_records')
                        ->where('patient_id', $row->user_id)
                        ->first();

                    if (! $existing) {
                        DB::table('medical_records')->insert([
                            'patient_id' => $row->user_id,
                            'age' => $row->age,
                            'groupe_sanguin' => $row->groupe_sanguin,
                            'general_info' => null,
                            'antecedents' => $row->antecedents,
                            'allergies' => $row->allergies,
                            'maladies_chroniques' => $row->maladies_chroniques,
                            'vaccins' => $row->vaccins,
                            'treatments' => json_encode([]),
                            'medical_history' => $row->antecedents,
                            'current_treatments' => json_encode([]),
                            'created_at' => $row->created_at ?? now(),
                            'updated_at' => now(),
                        ]);

                        continue;
                    }

                    $updates = [];

                    if ($existing->age === null && $row->age !== null) {
                        $updates['age'] = $row->age;
                    }

                    if ($existing->groupe_sanguin === null && $row->groupe_sanguin !== null) {
                        $updates['groupe_sanguin'] = $row->groupe_sanguin;
                    }

                    if ($existing->allergies === null && $row->allergies !== null) {
                        $updates['allergies'] = $row->allergies;
                    }

                    if ($existing->maladies_chroniques === null && $row->maladies_chroniques !== null) {
                        $updates['maladies_chroniques'] = $row->maladies_chroniques;
                    }

                    if ($existing->antecedents === null && $row->antecedents !== null) {
                        $updates['antecedents'] = $row->antecedents;
                    }

                    if ($existing->medical_history === null && $row->antecedents !== null) {
                        $updates['medical_history'] = $row->antecedents;
                    }

                    if ($existing->vaccins === null && $row->vaccins !== null) {
                        $updates['vaccins'] = $row->vaccins;
                    }

                    if ($updates !== []) {
                        $updates['updated_at'] = now();
                        DB::table('medical_records')
                            ->where('patient_id', $row->user_id)
                            ->update($updates);
                    }
                }
            });
    }

    public function down(): void
    {
        if (! Schema::hasTable('medical_records')) {
            return;
        }

        Schema::table('medical_records', function (Blueprint $table): void {
            $dropColumns = [];

            if (Schema::hasColumn('medical_records', 'vaccins')) {
                $dropColumns[] = 'vaccins';
            }

            if (Schema::hasColumn('medical_records', 'maladies_chroniques')) {
                $dropColumns[] = 'maladies_chroniques';
            }

            if (Schema::hasColumn('medical_records', 'groupe_sanguin')) {
                $dropColumns[] = 'groupe_sanguin';
            }

            if (Schema::hasColumn('medical_records', 'age')) {
                $dropColumns[] = 'age';
            }

            if ($dropColumns !== []) {
                $table->dropColumn($dropColumns);
            }
        });
    }
};
