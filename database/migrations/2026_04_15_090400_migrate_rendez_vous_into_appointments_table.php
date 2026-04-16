<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('appointments')) {
            return;
        }

        Schema::table('appointments', function (Blueprint $table): void {
            if (! Schema::hasColumn('appointments', 'legacy_source')) {
                $table->string('legacy_source', 120)->nullable()->after('cancelled_at');
            }

            if (! Schema::hasColumn('appointments', 'legacy_rendez_vous_id')) {
                $table->unsignedBigInteger('legacy_rendez_vous_id')->nullable()->after('legacy_source');
            }
        });

        if (! Schema::hasTable('rendez_vous') || ! Schema::hasTable('medecins')) {
            return;
        }

        DB::table('rendez_vous')
            ->orderBy('id')
            ->chunkById(200, function ($rows): void {
                foreach ($rows as $legacy) {
                    $alreadyMigrated = DB::table('appointments')
                        ->where('legacy_rendez_vous_id', $legacy->id)
                        ->exists();

                    if ($alreadyMigrated) {
                        continue;
                    }

                    $medecin = DB::table('medecins')->where('id', $legacy->medecin_id)->first();
                    $doctorUserId = $medecin?->user_id;

                    if (! $doctorUserId) {
                        continue;
                    }

                    $status = match (strtolower((string) $legacy->statut)) {
                        'confirme', 'confirmee' => 'confirmed',
                        'annule', 'annulee' => 'cancelled',
                        'termine', 'terminee' => 'completed',
                        'arrive' => 'arrived',
                        default => 'scheduled',
                    };

                    $appointmentAt = trim((string) $legacy->date.' '.(string) $legacy->heure);

                    DB::table('appointments')->insert([
                        'doctor_id' => $doctorUserId,
                        'patient_id' => $legacy->patient_id,
                        'appointment_at' => $appointmentAt,
                        'status' => $status,
                        'reason' => $legacy->motif,
                        'cancelled_at' => $status === 'cancelled' ? now() : null,
                        'legacy_source' => 'rendez_vous',
                        'legacy_rendez_vous_id' => $legacy->id,
                        'created_at' => $legacy->created_at ?? now(),
                        'updated_at' => now(),
                    ]);
                }
            });
    }

    public function down(): void
    {
        if (! Schema::hasTable('appointments')) {
            return;
        }

        DB::table('appointments')
            ->where('legacy_source', 'rendez_vous')
            ->whereNotNull('legacy_rendez_vous_id')
            ->delete();

        Schema::table('appointments', function (Blueprint $table): void {
            $dropColumns = [];

            if (Schema::hasColumn('appointments', 'legacy_rendez_vous_id')) {
                $dropColumns[] = 'legacy_rendez_vous_id';
            }

            if (Schema::hasColumn('appointments', 'legacy_source')) {
                $dropColumns[] = 'legacy_source';
            }

            if ($dropColumns !== []) {
                $table->dropColumn($dropColumns);
            }
        });
    }
};
