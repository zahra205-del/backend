<?php

namespace Database\Seeders;

use App\Models\MedicalRecord;
use App\Models\PatientProfile;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class MoufaddalAminePatientSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();

        $email = 'moufaddalamine26@gmail.com';
        $qrIdentifier = strtoupper('QR_'.str_replace(['@', '.'], '_', $email));

        $patient = User::updateOrCreate(
            ['email' => $email],
            [
                'name' => 'Moufaddal Amine',
                'password' => 'amine2006',
                'role' => 'patient',
                'is_active' => true,
                'email_verified_at' => $now,
                'biometric_enabled' => false,
                'face_embedding' => null,
                'face_embedding_updated_at' => null,
                'biometric_face_image_path' => null,
                'qr_identifier' => $qrIdentifier,
            ]
        );

        $this->syncPatientRole($patient);

        PatientProfile::updateOrCreate(
            ['user_id' => $patient->id],
            [
                'first_name' => 'Moufaddal',
                'last_name' => 'Amine',
                'date_of_birth' => '1996-02-18',
                'gender' => 'M',
                'phone' => '+212611000004',
                'address' => 'Rabat, Agdal',
                'emergency_contact' => 'Frere: +212611000104',
                'qr_code_ref' => 'QRPAT-'.$patient->id,
                'facial_recognition_ref' => null,
            ]
        );

        MedicalRecord::updateOrCreate(
            ['patient_id' => $patient->id],
            [
                'age' => 30,
                'groupe_sanguin' => 'O+',
                'general_info' => 'Patient de test complet pour scenario jury: consultation, ordonnance et dispensation pharmacie.',
                'antecedents' => [
                    'Appendicectomie 2019',
                    'Fracture radius droit consolidee 2016',
                    'Hospitalisation courte pour bronchite 2022',
                ],
                'allergies' => [
                    'Penicilline (eruption cutanee)',
                    'Pollen saisonnier',
                ],
                'maladies_chroniques' => [
                    'Asthme leger intermittent',
                    'Rhinite allergique',
                ],
                'vaccins' => [
                    'Tetanos 2025',
                    'Hepatite B 2023',
                    'COVID rappel 2025',
                    'Grippe saisonniere 2025',
                ],
                'treatments' => [
                    'Ventoline selon besoin',
                    'Loratadine 10mg en periode allergique',
                ],
                'medical_history' => [
                    'Consultation pneumologie 2024: asthme stable',
                    'Bilan sanguin 2025: resultats dans les normes',
                    'Episode de dyspnee moderee en mars 2025 sans hospitalisation',
                    'Suivi annuel medecine generale programme',
                ],
                'current_treatments' => [
                    'Ventoline inhalateur (si crise)',
                    'Loratadine 10mg 1 cp/j en cas de symptomes',
                ],
            ]
        );

        $doctor = User::query()
            ->where('role', 'medecin')
            ->where('email', 'medecin@test.com')
            ->first();

        if ($doctor) {
            $doctor->doctorPatients()->syncWithoutDetaching([
                $patient->id => ['attached_at' => $now],
            ]);
        }
    }

    private function syncPatientRole(User $patient): void
    {
        $role = Role::query()->where('name', 'patient')->first();

        if (! $role) {
            return;
        }

        $patient->roles()->syncWithoutDetaching([$role->id]);
    }
}
