<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call([
            AccessControlSeeder::class,
            UserProfilesSeeder::class,
            MoufaddalAminePatientSeeder::class,
            HospitalizationSeeder::class,
            PharmacyInventorySeeder::class,
            ClinicalWorkflowSeeder::class,
            CommunicationSecuritySeeder::class,
        ]);
    }
}
