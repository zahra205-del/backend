<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $roles = [
            ['name' => 'admin', 'label' => 'Administrateur'],
            ['name' => 'directeur', 'label' => 'Directeur'],
            ['name' => 'medecin', 'label' => 'Medecin'],
            ['name' => 'infirmiere', 'label' => 'Infirmiere'],
            ['name' => 'patient', 'label' => 'Patient'],
        ];

        foreach ($roles as $role) {
            $exists = DB::table('roles')->where('name', $role['name'])->exists();
            if (! $exists) {
                DB::table('roles')->insert([
                    'name' => $role['name'],
                    'label' => $role['label'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        DB::table('roles')->whereIn('name', ['admin', 'directeur', 'medecin', 'infirmiere', 'patient'])->delete();
    }
};
