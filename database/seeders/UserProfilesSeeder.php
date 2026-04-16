<?php

namespace Database\Seeders;

use App\Models\MedicalRecord;
use App\Models\Medecin;
use App\Models\PatientProfile;
use App\Models\Pharmacien;
use App\Models\Role;
use App\Models\Specialite;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class UserProfilesSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();

        $users = [
            [
                'name' => 'Admin Principal',
                'email' => 'admin@admin.com',
                'role' => 'admin',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Admin Test',
                'email' => 'admin@test.com',
                'role' => 'admin',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Directeur Central',
                'email' => 'directeur@test.com',
                'role' => 'directeur',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Sara Benali',
                'email' => 'receptionniste@test.com',
                'role' => 'receptionniste',
                'is_active' => true,
                'biometric_enabled' => true,
            ],
            [
                'name' => 'Amina Idrissi',
                'email' => 'infirmiere@test.com',
                'role' => 'infirmiere',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Nurse Karim',
                'email' => 'infirmier@test.com',
                'role' => 'infirmier',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Youssef El Fassi',
                'email' => 'pharmacien@test.com',
                'role' => 'pharmacien',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Dr. Hamid El Alaoui',
                'email' => 'medecin@test.com',
                'role' => 'medecin',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Dr. Leila Amrani',
                'email' => 'dr.leila.amrani@test.com',
                'role' => 'medecin',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Dr. Youssef Naji',
                'email' => 'dr.youssef.naji@test.com',
                'role' => 'medecin',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Patient Test',
                'email' => 'patient@test.com',
                'role' => 'patient',
                'is_active' => true,
                'biometric_enabled' => true,
            ],
            [
                'name' => 'Sara Mansouri',
                'email' => 'patient.sara@test.com',
                'role' => 'patient',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
            [
                'name' => 'Hassan Othmani',
                'email' => 'patient.hassan@test.com',
                'role' => 'patient',
                'is_active' => true,
                'biometric_enabled' => false,
            ],
        ];

        $seededUsers = [];

        foreach ($users as $payload) {
            $qrIdentifier = strtoupper('QR_'.str_replace(['@', '.'], '_', $payload['email']));
            $embedding = $payload['biometric_enabled']
                ? json_encode([0.11, 0.23, 0.31, 0.47, 0.53, 0.62, 0.74, 0.88, 0.19, 0.27, 0.39, 0.45, 0.58, 0.66, 0.72, 0.91])
                : null;

            $user = User::updateOrCreate(
                ['email' => $payload['email']],
                [
                    'name' => $payload['name'],
                    'password' => '123456',
                    'role' => $payload['role'],
                    'is_active' => $payload['is_active'],
                    'email_verified_at' => $now,
                    'biometric_enabled' => $payload['biometric_enabled'],
                    'face_embedding' => $embedding,
                    'face_embedding_updated_at' => $payload['biometric_enabled'] ? $now : null,
                    'biometric_face_image_path' => $payload['biometric_enabled'] ? 'biometric/faces/'.$payload['role'].'_'.$payload['name'].'.jpg' : null,
                    'qr_identifier' => $qrIdentifier,
                ]
            );

            $this->syncRole($user, $payload['role']);
            $seededUsers[$payload['email']] = $user;
        }

        $specialites = [
            'Medecine generale',
            'Cardiologie',
            'Dermatologie',
            'Pediatrie',
            'Neurologie',
        ];

        foreach ($specialites as $nom) {
            Specialite::updateOrCreate(['nom' => $nom]);
        }

        $doctorProfiles = [
            'medecin@test.com' => [
                'specialite' => 'Medecine generale',
                'numero_ordre' => 'ORD-MED-1001',
                'telephone' => '+212600000101',
                'adresse' => 'Bloc A, Hopital Central',
                'disponibilites' => ['Lundi 09:00', 'Mardi 14:00', 'Jeudi 10:30'],
            ],
            'dr.leila.amrani@test.com' => [
                'specialite' => 'Cardiologie',
                'numero_ordre' => 'ORD-MED-1002',
                'telephone' => '+212600000102',
                'adresse' => 'Bloc C, Hopital Central',
                'disponibilites' => ['Lundi 11:00', 'Mercredi 09:30', 'Vendredi 13:00'],
            ],
            'dr.youssef.naji@test.com' => [
                'specialite' => 'Dermatologie',
                'numero_ordre' => 'ORD-MED-1003',
                'telephone' => '+212600000103',
                'adresse' => 'Bloc B, Hopital Central',
                'disponibilites' => ['Mardi 08:30', 'Jeudi 15:00'],
            ],
        ];

        foreach ($doctorProfiles as $email => $profile) {
            $doctor = $seededUsers[$email] ?? null;
            if (! $doctor) {
                continue;
            }

            $specialite = Specialite::query()->where('nom', $profile['specialite'])->first();
            if (! $specialite) {
                continue;
            }

            Medecin::updateOrCreate(
                ['user_id' => $doctor->id],
                [
                    'specialite_id' => $specialite->id,
                    'nom' => $doctor->name,
                    'numero_ordre' => $profile['numero_ordre'],
                    'telephone' => $profile['telephone'],
                    'adresse' => $profile['adresse'],
                    'disponibilites' => $profile['disponibilites'],
                ]
            );
        }

        $pharmacien = $seededUsers['pharmacien@test.com'] ?? null;
        if ($pharmacien) {
            Pharmacien::updateOrCreate(
                ['user_id' => $pharmacien->id],
                [
                    'numero_ordre' => 'ORD-PHAR-2001',
                    'telephone' => '+212600000201',
                    'adresse' => 'Pharmacie centrale, Niveau 0',
                    'pharmacie_nom' => 'Pharmacie Centrale Hopital',
                ]
            );
        }

        $patientProfiles = [
            'patient@test.com' => [
                'first_name' => 'Patient',
                'last_name' => 'Test',
                'date_of_birth' => '1992-04-11',
                'gender' => 'M',
                'phone' => '+212611000001',
                'address' => 'Rabat, Quartier Hassan',
                'emergency_contact' => 'Mere: +212611000101',
                'record' => [
                    'age' => 33,
                    'groupe_sanguin' => 'A+',
                    'general_info' => 'Patient suivi pour asthme leger.',
                    'antecedents' => ['Appendicectomie 2018'],
                    'allergies' => ['Penicilline'],
                    'maladies_chroniques' => ['Asthme leger'],
                    'vaccins' => ['Tetanos 2024', 'Hepatite B 2023'],
                    'treatments' => ['Ventoline selon besoin'],
                    'medical_history' => ['Episodes asthmatiques saisonniers'],
                    'current_treatments' => ['Ventoline'],
                ],
            ],
            'patient.sara@test.com' => [
                'first_name' => 'Sara',
                'last_name' => 'Mansouri',
                'date_of_birth' => '1988-09-03',
                'gender' => 'F',
                'phone' => '+212611000002',
                'address' => 'Casablanca, Maarif',
                'emergency_contact' => 'Epoux: +212611000102',
                'record' => [
                    'age' => 37,
                    'groupe_sanguin' => 'O+',
                    'general_info' => 'Suivi cardiologique post partum.',
                    'antecedents' => ['Hypertension post partum 2021'],
                    'allergies' => [],
                    'maladies_chroniques' => ['HTA controlee'],
                    'vaccins' => ['COVID rappel 2025'],
                    'treatments' => ['Amlodipine 5mg'],
                    'medical_history' => ['Palpitations intermittentes'],
                    'current_treatments' => ['Amlodipine 5mg'],
                ],
            ],
            'patient.hassan@test.com' => [
                'first_name' => 'Hassan',
                'last_name' => 'Othmani',
                'date_of_birth' => '1979-01-24',
                'gender' => 'M',
                'phone' => '+212611000003',
                'address' => 'Fes, Ville Nouvelle',
                'emergency_contact' => 'Frere: +212611000103',
                'record' => [
                    'age' => 46,
                    'groupe_sanguin' => 'B-',
                    'general_info' => 'Patient diabetique type 2.',
                    'antecedents' => ['Hernie discale 2016'],
                    'allergies' => ['Pollen'],
                    'maladies_chroniques' => ['Diabete type 2'],
                    'vaccins' => ['Grippe 2025'],
                    'treatments' => ['Metformine 850mg'],
                    'medical_history' => ['Suivi glycemique trimestriel'],
                    'current_treatments' => ['Metformine 850mg'],
                ],
            ],
        ];

        foreach ($patientProfiles as $email => $profile) {
            $patient = $seededUsers[$email] ?? null;
            if (! $patient) {
                continue;
            }

            PatientProfile::updateOrCreate(
                ['user_id' => $patient->id],
                [
                    'first_name' => $profile['first_name'],
                    'last_name' => $profile['last_name'],
                    'date_of_birth' => $profile['date_of_birth'],
                    'gender' => $profile['gender'],
                    'phone' => $profile['phone'],
                    'address' => $profile['address'],
                    'emergency_contact' => $profile['emergency_contact'],
                    'qr_code_ref' => 'QRPAT-'.$patient->id,
                    'facial_recognition_ref' => $patient->biometric_enabled ? 'FACE-'.$patient->id : null,
                ]
            );

            MedicalRecord::updateOrCreate(
                ['patient_id' => $patient->id],
                $profile['record']
            );
        }

        $generalist = $seededUsers['medecin@test.com'] ?? null;
        $cardiologist = $seededUsers['dr.leila.amrani@test.com'] ?? null;

        foreach (['patient@test.com', 'patient.sara@test.com', 'patient.hassan@test.com'] as $patientEmail) {
            $patient = $seededUsers[$patientEmail] ?? null;
            if (! $patient) {
                continue;
            }

            if ($generalist) {
                $generalist->doctorPatients()->syncWithoutDetaching([
                    $patient->id => ['attached_at' => $now],
                ]);
            }

            if ($cardiologist && $patientEmail !== 'patient.hassan@test.com') {
                $cardiologist->doctorPatients()->syncWithoutDetaching([
                    $patient->id => ['attached_at' => $now->copy()->subDays(5)],
                ]);
            }
        }
    }

    private function syncRole(User $user, string $roleName): void
    {
        $role = Role::query()->where('name', $roleName)->first();
        if (! $role) {
            return;
        }

        $user->roles()->sync([$role->id]);
    }
}
