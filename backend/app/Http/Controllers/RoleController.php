<?php

namespace App\Http\Controllers;

use App\Http\Requests\AssignRoleRequest;
use App\Http\Requests\StoreRoleRequest;
use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoleController extends Controller
{
    public function index(): JsonResponse
    {
        $roles = Role::query()->with('permissions:id,name,label')->orderBy('name')->get();

        return response()->json(['data' => $roles]);
    }

    public function store(StoreRoleRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $role = Role::create([
            'name' => $validated['name'],
            'label' => $validated['label'] ?? null,
        ]);

        if (! empty($validated['permissions'])) {
            $permissionIds = collect($validated['permissions'])
                ->map(function (string $permissionName): int {
                    return Permission::firstOrCreate(['name' => $permissionName])->id;
                })
                ->all();

            $role->permissions()->sync($permissionIds);
        }

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin_role_created',
            'auditable_type' => Role::class,
            'auditable_id' => $role->id,
            'meta' => ['name' => $role->name],
        ]);

        return response()->json([
            'message' => 'Role cree avec succes.',
            'data' => $role->load('permissions:id,name,label'),
        ], 201);
    }

    public function assignToUser(AssignRoleRequest $request, int $userId): JsonResponse
    {
        $user = User::findOrFail($userId);
        $role = Role::findOrFail($request->validated()['role_id']);

        $user->roles()->sync([$role->id]);
        $user->role = $role->name;
        $user->save();

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin_role_assigned',
            'auditable_type' => User::class,
            'auditable_id' => $user->id,
            'meta' => ['role' => $role->name],
        ]);

        return response()->json([
            'message' => 'Role assigne avec succes.',
            'data' => $user->load('roles:id,name,label'),
        ]);
    }
}
