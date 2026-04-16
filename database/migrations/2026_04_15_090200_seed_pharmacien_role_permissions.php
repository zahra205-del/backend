<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('roles')) {
            return;
        }

        $now = now();

        $roleId = DB::table('roles')->where('name', 'pharmacien')->value('id');
        if (! $roleId) {
            DB::table('roles')->insert([
                'name' => 'pharmacien',
                'label' => 'Pharmacien',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $roleId = DB::table('roles')->where('name', 'pharmacien')->value('id');
        }

        if (! Schema::hasTable('permissions') || ! Schema::hasTable('permission_role') || ! $roleId) {
            return;
        }

        $permissions = [
            ['name' => 'pharmacy.read', 'label' => 'Consulter les stocks pharmacie'],
            ['name' => 'pharmacy.manage', 'label' => 'Gerer les mouvements pharmacie'],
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

            if (! $permissionId) {
                continue;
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
        if (! Schema::hasTable('roles') || ! Schema::hasTable('permission_role')) {
            return;
        }

        $roleId = DB::table('roles')->where('name', 'pharmacien')->value('id');
        if (! $roleId) {
            return;
        }

        if (Schema::hasTable('permissions')) {
            $permissionIds = DB::table('permissions')
                ->whereIn('name', ['pharmacy.read', 'pharmacy.manage'])
                ->pluck('id')
                ->all();

            if ($permissionIds !== []) {
                DB::table('permission_role')
                    ->where('role_id', $roleId)
                    ->whereIn('permission_id', $permissionIds)
                    ->delete();
            }
        }

        DB::table('roles')->where('id', $roleId)->delete();
    }
};
