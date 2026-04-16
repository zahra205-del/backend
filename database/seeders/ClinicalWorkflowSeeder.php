<?php

namespace Database\Seeders;

use App\Models\Admission;
use App\Models\AdmissionBedHistory;
use App\Models\Analyse;
use App\Models\Appointment;
use App\Models\Bed;
use App\Models\Consultation;
use App\Models\Medecin;
use App\Models\MedicalRecord;
use App\Models\Ordonnance;
use App\Models\OrdonnanceLigne;
use App\Models\PatientOrientation;
use App\Models\PharmacyDispensation;
use App\Models\PharmacyProduct;
use App\Models\PharmacyStockMovement;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class ClinicalWorkflowSeeder extends Seeder
{
    public function run(): void
    {
        $users = User::query()
            ->whereIn('email', [
                'medecin@test.com',
                'dr.leila.amrani@test.com',
                'dr.youssef.naji@test.com',
                'receptionniste@test.com',
                'pharmacien@test.com',
                'patient@test.com',
                'patient.sara@test.com',
                'patient.hassan@test.com',
            ])
            ->get()
            ->keyBy('email');

        $doctorGeneral = $users->get('medecin@test.com');
        $doctorCardio = $users->get('dr.leila.amrani@test.com');
        $doctorDerma = $users->get('dr.youssef.naji@test.com');
        $receptionist = $users->get('receptionniste@test.com');
        $pharmacien = $users->get('pharmacien@test.com');

        $patientOne = $users->get('patient@test.com');
        $patientTwo = $users->get('patient.sara@test.com');
        $patientThree = $users->get('patient.hassan@test.com');

        if (! $doctorGeneral || ! $doctorCardio || ! $patientOne || ! $patientTwo || ! $patientThree) {
            return;
        }

        $appointments = [
            [
                'doctor_id' => $doctorGeneral->id,
                'patient_id' => $patientOne->id,
                'appointment_at' => Carbon::now()->subDays(7)->setTime(9, 30, 0),
                'status' => 'completed',
                'reason' => 'Suivi asthme et adaptation traitement',
                'legacy_source' => 'seed',
            ],
            [
                'doctor_id' => $doctorCardio->id,
                'patient_id' => $patientTwo->id,
                'appointment_at' => Carbon::now()->subDays(2)->setTime(11, 0, 0),
                'status' => 'validated',
                'reason' => 'Controle tension arterielle et palpitations',
                'legacy_source' => 'seed',
            ],
            [
                'doctor_id' => $doctorDerma?->id ?? $doctorGeneral->id,
                'patient_id' => $patientThree->id,
                'appointment_at' => Carbon::now()->addDays(2)->setTime(15, 0, 0),
                'status' => 'confirmed',
                'reason' => 'Controle cutane pre-diabete',
                'legacy_source' => 'seed',
            ],
            [
                'doctor_id' => $doctorGeneral->id,
                'patient_id' => $patientThree->id,
                'appointment_at' => Carbon::now()->subDays(1)->setTime(10, 0, 0),
                'status' => 'cancelled',
                'reason' => 'Consultation reportee par le patient',
                'legacy_source' => 'seed',
            ],
        ];

        foreach ($appointments as $payload) {
            Appointment::updateOrCreate(
                [
                    'doctor_id' => $payload['doctor_id'],
                    'patient_id' => $payload['patient_id'],
                    'appointment_at' => $payload['appointment_at'],
                ],
                [
                    'status' => $payload['status'],
                    'reason' => $payload['reason'],
                    'cancelled_at' => $payload['status'] === 'cancelled' ? Carbon::now()->subDay() : null,
                    'legacy_source' => $payload['legacy_source'],
                    'legacy_rendez_vous_id' => null,
                ]
            );
        }

        $records = MedicalRecord::query()
            ->whereIn('patient_id', [$patientOne->id, $patientTwo->id, $patientThree->id])
            ->get()
            ->keyBy('patient_id');

        $consultationRows = [
            [
                'doctor_id' => $doctorGeneral->id,
                'patient_id' => $patientOne->id,
                'consultation_date' => Carbon::now()->subDays(7)->setTime(10, 15, 0),
                'notes' => 'Legere gene respiratoire nocturne. Saturation stable.',
                'diagnosis' => 'Asthme leger persistant',
                'treatment' => 'Maintenir bronchodilatateur si crise.',
                'ai_suggestions' => 'Renforcer education therapeutique et suivi trimestriel.',
            ],
            [
                'doctor_id' => $doctorCardio->id,
                'patient_id' => $patientTwo->id,
                'consultation_date' => Carbon::now()->subDays(2)->setTime(11, 45, 0),
                'notes' => 'Palpitations episodiques sans douleur thoracique.',
                'diagnosis' => 'HTA controlee, bilan cardio a completer',
                'treatment' => 'Poursuite Amlodipine + hygiene de vie',
                'ai_suggestions' => 'Programmer holter tensionnel et ECG de controle.',
            ],
            [
                'doctor_id' => $doctorGeneral->id,
                'patient_id' => $patientThree->id,
                'consultation_date' => Carbon::now()->subDays(1)->setTime(16, 15, 0),
                'notes' => 'Glycemie a jeun legerement elevee. Patient observant.',
                'diagnosis' => 'Diabete type 2 equilibre partiel',
                'treatment' => 'Poursuite Metformine, bilan HbA1c dans 3 mois',
                'ai_suggestions' => 'Renforcer programme nutritionnel et activite physique.',
            ],
        ];

        $consultations = [];

        foreach ($consultationRows as $payload) {
            $consultation = Consultation::updateOrCreate(
                [
                    'doctor_id' => $payload['doctor_id'],
                    'patient_id' => $payload['patient_id'],
                    'consultation_date' => $payload['consultation_date'],
                ],
                [
                    'medical_record_id' => $records[$payload['patient_id']]->id ?? null,
                    'notes' => $payload['notes'],
                    'diagnosis' => $payload['diagnosis'],
                    'treatment' => $payload['treatment'],
                    'ai_suggestions' => $payload['ai_suggestions'],
                ]
            );

            $consultations[$payload['patient_id']] = $consultation;
        }

        Analyse::updateOrCreate(
            [
                'patient_id' => $patientOne->id,
                'consultation_id' => $consultations[$patientOne->id]->id,
                'type' => 'NFS complete',
                'date' => Carbon::now()->subDays(6)->toDateString(),
            ],
            [
                'document_type' => Analyse::DOCUMENT_TYPE_ANALYSE,
                'statut' => 'Disponible',
                'notes' => 'Leucocytes dans les normes.',
                'uploaded_by' => $doctorGeneral->id,
            ]
        );

        Analyse::updateOrCreate(
            [
                'patient_id' => $patientTwo->id,
                'consultation_id' => $consultations[$patientTwo->id]->id,
                'type' => 'Radio thorax',
                'date' => Carbon::now()->subDays(2)->toDateString(),
            ],
            [
                'document_type' => Analyse::DOCUMENT_TYPE_RADIO,
                'statut' => 'Disponible',
                'notes' => 'Pas d anomalie majeure visible.',
                'uploaded_by' => $doctorCardio->id,
            ]
        );

        $medecinsByUser = Medecin::query()
            ->whereIn('user_id', [$doctorGeneral->id, $doctorCardio->id])
            ->get()
            ->keyBy('user_id');

        $products = PharmacyProduct::query()
            ->whereIn('sku', ['MED-VENT-100', 'MED-PARA-500', 'MED-AMOX-1G', 'MED-INSU-RAP'])
            ->get()
            ->keyBy('sku');

        $ordonnances = [
            [
                'patient' => $patientOne,
                'doctor' => $doctorGeneral,
                'consultation' => $consultations[$patientOne->id],
                'date' => Carbon::now()->subDays(7)->toDateString(),
                'details' => 'Traitement de fond et si besoin en crise.',
                'status' => 'dispensed',
                'lines' => [
                    ['sku' => 'MED-VENT-100', 'label' => 'Ventoline 100mcg', 'quantity' => 2, 'dispensed' => 2, 'posologie' => '2 bouffees en cas de crise', 'duree' => '30 jours'],
                    ['sku' => 'MED-PARA-500', 'label' => 'Paracetamol 500mg', 'quantity' => 12, 'dispensed' => 12, 'posologie' => '1 comprime si douleur', 'duree' => '5 jours'],
                ],
            ],
            [
                'patient' => $patientTwo,
                'doctor' => $doctorCardio,
                'consultation' => $consultations[$patientTwo->id],
                'date' => Carbon::now()->subDays(2)->toDateString(),
                'details' => 'Traitement antibiotique courte duree.',
                'status' => 'pending',
                'lines' => [
                    ['sku' => 'MED-AMOX-1G', 'label' => 'Amoxicilline 1g', 'quantity' => 14, 'dispensed' => 0, 'posologie' => '1 comprime matin et soir', 'duree' => '7 jours'],
                ],
            ],
            [
                'patient' => $patientThree,
                'doctor' => $doctorGeneral,
                'consultation' => $consultations[$patientThree->id],
                'date' => Carbon::now()->subDays(1)->toDateString(),
                'details' => 'Ajustement de traitement antidiabetique.',
                'status' => 'partially_dispensed',
                'lines' => [
                    ['sku' => 'MED-INSU-RAP', 'label' => 'Insuline rapide', 'quantity' => 6, 'dispensed' => 4, 'posologie' => 'Selon schema glycemique', 'duree' => '30 jours'],
                ],
            ],
        ];

        foreach ($ordonnances as $payload) {
            $medecin = $medecinsByUser[$payload['doctor']->id] ?? null;
            $ordonnance = Ordonnance::updateOrCreate(
                [
                    'patient_id' => $payload['patient']->id,
                    'consultation_id' => $payload['consultation']->id,
                    'date' => $payload['date'],
                ],
                [
                    'medecin_id' => $medecin?->id,
                    'details' => $payload['details'],
                    'status' => $payload['status'],
                    'validated_by' => $payload['status'] === 'pending' ? null : ($pharmacien?->id ?? null),
                    'validated_at' => $payload['status'] === 'pending' ? null : Carbon::now()->subDay(),
                    'dispensed_at' => $payload['status'] === 'dispensed' ? Carbon::now()->subHours(6) : null,
                ]
            );

            foreach ($payload['lines'] as $linePayload) {
                $product = $products[$linePayload['sku']] ?? null;

                $line = OrdonnanceLigne::updateOrCreate(
                    [
                        'ordonnance_id' => $ordonnance->id,
                        'product_id' => $product?->id,
                    ],
                    [
                        'product_label' => $linePayload['label'],
                        'posologie' => $linePayload['posologie'],
                        'quantite' => $linePayload['quantity'],
                        'quantite_dispensee' => 0,
                        'duree' => $linePayload['duree'],
                        'instructions' => 'Suivre prescription medicale.',
                    ]
                );

                $line->quantite = $linePayload['quantity'];
                $line->save();

                if ($linePayload['dispensed'] > 0 && $product && $pharmacien) {
                    $this->ensureDispensation(
                        ordonnance: $ordonnance,
                        line: $line,
                        product: $product,
                        quantity: (float) $linePayload['dispensed'],
                        pharmacienId: $pharmacien->id
                    );
                }
            }

            $ordonnance->load('lignes');
            $remaining = $ordonnance->lignes->contains(function (OrdonnanceLigne $line): bool {
                return (float) ($line->quantite_dispensee ?? 0) < (float) ($line->quantite ?? 0);
            });

            if ($payload['status'] === 'pending') {
                $ordonnance->status = 'pending';
                $ordonnance->validated_at = null;
                $ordonnance->validated_by = null;
                $ordonnance->dispensed_at = null;
            } elseif ($remaining) {
                $ordonnance->status = 'partially_dispensed';
                $ordonnance->validated_at = $ordonnance->validated_at ?? Carbon::now()->subHours(4);
                $ordonnance->validated_by = $ordonnance->validated_by ?? $pharmacien?->id;
                $ordonnance->dispensed_at = null;
            } else {
                $ordonnance->status = 'dispensed';
                $ordonnance->validated_at = $ordonnance->validated_at ?? Carbon::now()->subHours(4);
                $ordonnance->validated_by = $ordonnance->validated_by ?? $pharmacien?->id;
                $ordonnance->dispensed_at = $ordonnance->dispensed_at ?? Carbon::now()->subHours(2);
            }

            $ordonnance->save();
        }

        if ($receptionist) {
            PatientOrientation::updateOrCreate(
                [
                    'patient_id' => $patientOne->id,
                    'target_service' => 'Pneumologie',
                    'oriented_at' => Carbon::now()->subDays(7),
                ],
                [
                    'receptionist_id' => $receptionist->id,
                    'doctor_id' => $doctorGeneral->id,
                    'priority' => 'normal',
                    'status' => 'completed',
                    'orientation_notes' => 'Patient dirige vers consultation medecine generale.',
                    'availability_snapshot' => ['slots' => ['09:30', '10:00']],
                ]
            );

            PatientOrientation::updateOrCreate(
                [
                    'patient_id' => $patientTwo->id,
                    'target_service' => 'Cardiologie',
                    'oriented_at' => Carbon::now()->subDays(2),
                ],
                [
                    'receptionist_id' => $receptionist->id,
                    'doctor_id' => $doctorCardio->id,
                    'priority' => 'high',
                    'status' => 'in_progress',
                    'orientation_notes' => 'Palpitations signalees, suivi prioritaire.',
                    'availability_snapshot' => ['slots' => ['11:00', '11:30']],
                ]
            );

            PatientOrientation::updateOrCreate(
                [
                    'patient_id' => $patientThree->id,
                    'target_service' => 'Medecine generale',
                    'oriented_at' => Carbon::now()->subDay(),
                ],
                [
                    'receptionist_id' => $receptionist->id,
                    'doctor_id' => $doctorGeneral->id,
                    'priority' => 'normal',
                    'status' => 'pending',
                    'orientation_notes' => 'Controle metabolique programme.',
                    'availability_snapshot' => ['slots' => ['16:15', '16:45']],
                ]
            );
        }

        $cardioBed = Bed::query()
            ->whereHas('service', fn ($q) => $q->where('name', 'Cardiologie'))
            ->where('bed_letter', 'A')
            ->orderBy('id')
            ->first();

        $urgBed = Bed::query()
            ->whereHas('service', fn ($q) => $q->where('name', 'Urgences'))
            ->where('bed_letter', 'A')
            ->orderBy('id')
            ->first();

        if ($cardioBed) {
            $activeAdmission = Admission::updateOrCreate(
                [
                    'patient_id' => $patientTwo->id,
                    'admitted_at' => Carbon::now()->subHours(18),
                ],
                [
                    'service_id' => $cardioBed->service_id,
                    'room_id' => $cardioBed->room_id,
                    'bed_id' => $cardioBed->id,
                    'status' => 'admitted',
                    'discharged_at' => null,
                ]
            );

            $cardioBed->status = 'occupied';
            $cardioBed->save();

            AdmissionBedHistory::updateOrCreate(
                [
                    'admission_id' => $activeAdmission->id,
                    'bed_id' => $cardioBed->id,
                    'admitted_to_bed_at' => $activeAdmission->admitted_at,
                ],
                [
                    'discharged_from_bed_at' => null,
                    'notes' => 'Admission cardiologie active.',
                ]
            );
        }

        if ($urgBed) {
            $pastAdmission = Admission::updateOrCreate(
                [
                    'patient_id' => $patientThree->id,
                    'admitted_at' => Carbon::now()->subDays(4),
                ],
                [
                    'service_id' => $urgBed->service_id,
                    'room_id' => $urgBed->room_id,
                    'bed_id' => $urgBed->id,
                    'status' => 'discharged',
                    'discharged_at' => Carbon::now()->subDays(3),
                ]
            );

            $urgBed->status = 'available';
            $urgBed->save();

            AdmissionBedHistory::updateOrCreate(
                [
                    'admission_id' => $pastAdmission->id,
                    'bed_id' => $urgBed->id,
                    'admitted_to_bed_at' => $pastAdmission->admitted_at,
                ],
                [
                    'discharged_from_bed_at' => $pastAdmission->discharged_at,
                    'notes' => 'Sortie apres observation stable.',
                ]
            );
        }
    }

    private function ensureDispensation(
        Ordonnance $ordonnance,
        OrdonnanceLigne $line,
        PharmacyProduct $product,
        float $quantity,
        int $pharmacienId,
    ): void {
        $existing = PharmacyDispensation::query()
            ->where('ordonnance_id', $ordonnance->id)
            ->where('ordonnance_ligne_id', $line->id)
            ->where('quantity', $quantity)
            ->first();

        if ($existing) {
            $line->quantite_dispensee = max((float) $line->quantite_dispensee, (float) $quantity);
            $line->save();
            return;
        }

        $stockBefore = (float) $product->current_stock;
        $stockAfter = max(0, $stockBefore - $quantity);
        $actualDispensed = $stockBefore >= $quantity ? $quantity : $stockBefore;

        if ($actualDispensed <= 0) {
            return;
        }

        $product->current_stock = $stockAfter;
        $product->save();

        $movement = PharmacyStockMovement::create([
            'product_id' => $product->id,
            'movement_type' => 'out',
            'quantity_change' => -$actualDispensed,
            'stock_before' => $stockBefore,
            'stock_after' => $stockAfter,
            'reason' => 'Dispensation ordonnance #'.$ordonnance->id,
            'reference_type' => 'ordonnance',
            'reference_id' => $ordonnance->id,
            'performed_by' => $pharmacienId,
            'meta' => [
                'seed' => true,
                'ordonnance_ligne_id' => $line->id,
            ],
        ]);

        PharmacyDispensation::create([
            'ordonnance_id' => $ordonnance->id,
            'ordonnance_ligne_id' => $line->id,
            'product_id' => $product->id,
            'pharmacien_user_id' => $pharmacienId,
            'quantity' => $actualDispensed,
            'dispensed_at' => Carbon::now()->subHours(2),
            'status' => 'dispensed',
            'meta' => [
                'seed' => true,
                'movement_id' => $movement->id,
            ],
        ]);

        $line->quantite_dispensee = min(
            (float) ($line->quantite ?? 0),
            (float) ($line->quantite_dispensee ?? 0) + $actualDispensed
        );
        $line->save();
    }
}
