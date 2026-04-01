<?php

namespace Database\Seeders;

use App\Models\Analyse;
use App\Models\Medecin;
use App\Models\Ordonnance;
use App\Models\PatientRecord;
use App\Models\RendezVous;
use App\Models\Specialite;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $users = [
            [
                'name' => 'Admin',
                'email' => 'admin@admin.com',
                'role' => 'admin',
            ],
            [
                'name' => 'Medecin',
                'email' => 'medecin@test.com',
                'role' => 'medecin',
            ],
            [
                'name' => 'Infirmiere',
                'email' => 'infirmiere@test.com',
                'role' => 'infirmiere',
            ],
            [
                'name' => 'Patient',
                'email' => 'patient@test.com',
                'role' => 'patient',
            ],
        ];

        foreach ($users as $user) {
            User::updateOrCreate(
                ['email' => $user['email']],
                [
                    'name' => $user['name'],
                    'password' => Hash::make('123456'),
                    'role' => $user['role'],
                ]
            );
        }

        $specialites = [
            'Cardiologie',
            'Dermatologie',
            'Pediatrie',
            'Medecine generale',
            'Neurologie',
        ];

        foreach ($specialites as $nom) {
            Specialite::updateOrCreate(['nom' => $nom]);
        }

        $medecinsData = [
            [
                'nom' => 'Dr. Leila Amrani',
                'specialite' => 'Cardiologie',
                'disponibilites' => ['Lundi 09:00', 'Mercredi 11:30', 'Vendredi 15:00'],
            ],
            [
                'nom' => 'Dr. Youssef Naji',
                'specialite' => 'Dermatologie',
                'disponibilites' => ['Mardi 10:00', 'Jeudi 14:00'],
            ],
            [
                'nom' => 'Dr. Salma Idrissi',
                'specialite' => 'Pediatrie',
                'disponibilites' => ['Lundi 13:00', 'Jeudi 09:30'],
            ],
            [
                'nom' => 'Dr. Hamid El Alaoui',
                'specialite' => 'Medecine generale',
                'disponibilites' => ['Lundi 08:30', 'Mardi 16:00', 'Samedi 11:00'],
            ],
            [
                'nom' => 'Dr. Nadia Benomar',
                'specialite' => 'Neurologie',
                'disponibilites' => ['Mercredi 10:00', 'Vendredi 12:00'],
            ],
        ];

        foreach ($medecinsData as $item) {
            $specialite = Specialite::where('nom', $item['specialite'])->first();

            Medecin::updateOrCreate(
                ['nom' => $item['nom']],
                [
                    'specialite_id' => $specialite?->id,
                    'disponibilites' => $item['disponibilites'],
                ]
            );
        }

        $patient = User::where('email', 'patient@test.com')->first();

        if (! $patient) {
            return;
        }

        PatientRecord::updateOrCreate(
            ['user_id' => $patient->id],
            [
                'age' => 33,
                'groupe_sanguin' => 'A+',
                'allergies' => ['Penicilline', 'Pollen'],
                'maladies_chroniques' => ['Asthme leger'],
                'antecedents' => ['Appendicectomie - 2018'],
                'vaccins' => ['Tetanos - 2024', 'Hepatite B - 2023'],
            ]
        );

        $medecinGeneraliste = Medecin::where('nom', 'Dr. Hamid El Alaoui')->first();
        $medecinCardio = Medecin::where('nom', 'Dr. Leila Amrani')->first();

        if ($medecinGeneraliste) {
            Ordonnance::updateOrCreate(
                [
                    'patient_id' => $patient->id,
                    'date' => '2026-03-15',
                ],
                [
                    'medecin_id' => $medecinGeneraliste->id,
                    'details' => 'Ventoline 100mcg - 2 bouffees si crise, pendant 30 jours.',
                ]
            );
        }

        Analyse::updateOrCreate(
            [
                'patient_id' => $patient->id,
                'type' => 'NFS complete',
                'date' => '2026-03-18',
            ],
            ['statut' => 'Disponible']
        );

        if ($medecinCardio) {
            RendezVous::updateOrCreate(
                [
                    'patient_id' => $patient->id,
                    'medecin_id' => $medecinCardio->id,
                    'date' => '2026-04-02',
                    'heure' => '11:30',
                ],
                [
                    'motif' => 'Consultation de suivi cardiologique.',
                    'statut' => 'Confirme',
                ]
            );
        }
    }
}
