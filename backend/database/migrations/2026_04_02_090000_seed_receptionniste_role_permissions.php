<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();

        $roleId = DB::table('roles')->where('name', 'receptionniste')->value('id');

        if (! $roleId) {
            DB::table('roles')->insert([
                'name' => 'receptionniste',
                'label' => 'Receptionniste',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $roleId = DB::table('roles')->where('name', 'receptionniste')->value('id');
        }

        $permissions = [
            ['name' => 'patient.search', 'label' => 'Rechercher un patient'],
            ['name' => 'patient.create', 'label' => 'Creer un patient'],
            ['name' => 'admission.create', 'label' => 'Initier une admission'],
            ['name' => 'appointment.read', 'label' => 'Consulter les rendez-vous'],
            ['name' => 'orientation.manage', 'label' => 'Orienter vers un service'],
        ];

        foreach ($permissions as $permission) {
            $permissionId = DB::table('permissions')->where('name', $permission['name'])->value('id');

            if (! $permissionId) {
                DB::table('permissions')->insert([
                    'name' => $permission['name'],
                    'label' => $permission['label'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                $permissionId = DB::table('permissions')->where('name', $permission['name'])->value('id');
            }

            $pivotExists = DB::table('permission_role')
                ->where('permission_id', $permissionId)
                ->where('role_id', $roleId)
                ->exists();

            if (! $pivotExists) {
                DB::table('permission_role')->insert([
                    'permission_id' => $permissionId,
                    'role_id' => $roleId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }
    }

    public function down(): void
    {
        $roleId = DB::table('roles')->where('name', 'receptionniste')->value('id');

        if (! $roleId) {
            return;
        }

        $permissionNames = [
            'patient.search',
            'patient.create',
            'admission.create',
            'appointment.read',
            'orientation.manage',
        ];

        $permissionIds = DB::table('permissions')
            ->whereIn('name', $permissionNames)
            ->pluck('id')
            ->all();

        DB::table('permission_role')
            ->where('role_id', $roleId)
            ->whereIn('permission_id', $permissionIds)
            ->delete();

        DB::table('roles')->where('id', $roleId)->delete();
    }
};
