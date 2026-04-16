<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class TestUsersSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            [
                'name' => 'Dr. Ahmed Medecin',
                'email' => 'medecin@test.com',
                'password' => 'password123',
                'email_verified_at' => now(),
                'role' => 'medecin',
            ],
            [
                'name' => 'Admin User',
                'email' => 'admin@test.com',
                'password' => 'password123',
                'email_verified_at' => now(),
                'role' => 'admin',
            ],
            [
                'name' => 'Patient Test',
                'email' => 'patient@test.com',
                'password' => 'password123',
                'email_verified_at' => now(),
                'role' => 'patient',
            ],
        ];

        foreach ($users as $userData) {
            User::firstOrCreate(
                ['email' => $userData['email']],
                array_merge($userData, ['password' => Hash::make($userData['password'])])
            );
        }
    }
}
