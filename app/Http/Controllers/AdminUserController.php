<?php

namespace App\Http\Controllers;

use App\Http\Requests\AdminStoreUserRequest;
use App\Http\Requests\AdminUpdateUserRequest;
use App\Models\AuditLog;
use App\Models\MedicalRecord;
use App\Models\PatientProfile;
use App\Models\Pharmacien;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AdminUserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $perPage = max(1, min(100, (int) $request->query('per_page', 10)));

        $users = User::query()
            ->with('roles:id,name,label')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($nested) use ($search): void {
                    $nested->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('id')
            ->paginate($perPage);

        return response()->json($users);
    }

    public function store(AdminStoreUserRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $role = Role::query()->where('name', $validated['role'])->first();
        if (! $role) {
            return response()->json(['message' => 'Role invalide.'], 422);
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $role->name,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $user->roles()->sync([$role->id]);

        $this->ensureRoleRelatedData($user, $validated);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin_user_created',
            'auditable_type' => User::class,
            'auditable_id' => $user->id,
            'meta' => ['email' => $user->email, 'role' => $role->name],
        ]);

        return response()->json([
            'message' => 'Utilisateur cree avec succes.',
            'data' => $user->load('roles:id,name,label'),
        ], 201);
    }

    public function update(AdminUpdateUserRequest $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $validated = $request->validated();

        if (array_key_exists('email', $validated)) {
            $request->validate([
                'email' => ['email', Rule::unique('users', 'email')->ignore($user->id)],
            ]);
            $user->email = $validated['email'];
        }

        if (array_key_exists('name', $validated)) {
            $user->name = $validated['name'];
        }

        if (! empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
        }

        if (array_key_exists('is_active', $validated)) {
            $user->is_active = (bool) $validated['is_active'];
        }

        if (array_key_exists('role', $validated)) {
            $role = Role::query()->where('name', $validated['role'])->first();
            if (! $role) {
                return response()->json(['message' => 'Role invalide.'], 422);
            }

            $user->role = $role->name;
            $user->roles()->sync([$role->id]);
        }

        $user->save();

        $this->ensureRoleRelatedData($user, $validated);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin_user_updated',
            'auditable_type' => User::class,
            'auditable_id' => $user->id,
            'meta' => ['role' => $user->role, 'is_active' => $user->is_active],
        ]);

        return response()->json([
            'message' => 'Utilisateur mis a jour avec succes.',
            'data' => $user->load('roles:id,name,label'),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $actor = $request->user();
        $user = User::findOrFail($id);

        if ($actor->id === $user->id) {
            return response()->json(['message' => 'Suppression de votre propre compte interdite.'], 422);
        }

        $meta = ['email' => $user->email, 'role' => $user->role];
        $user->delete();

        AuditLog::create([
            'user_id' => $actor->id,
            'action' => 'admin_user_deleted',
            'auditable_type' => User::class,
            'auditable_id' => $id,
            'meta' => $meta,
        ]);

        return response()->json(['message' => 'Utilisateur supprime avec succes.']);
    }

    public function toggleActive(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $user->is_active = ! $user->is_active;
        $user->save();

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin_user_toggled_active',
            'auditable_type' => User::class,
            'auditable_id' => $user->id,
            'meta' => ['is_active' => $user->is_active],
        ]);

        return response()->json([
            'message' => 'Statut utilisateur mis a jour.',
            'data' => $user,
        ]);
    }

    private function ensureRoleRelatedData(User $user, array $payload): void
    {
        if ($user->role === 'pharmacien') {
            Pharmacien::firstOrCreate(
                ['user_id' => $user->id],
                [
                    'telephone' => $payload['phone'] ?? null,
                ]
            );

            return;
        }

        if ($user->role !== 'patient') {
            return;
        }

        $nameParts = preg_split('/\s+/', trim($user->name)) ?: [];
        $firstName = $payload['first_name'] ?? ($nameParts[0] ?? 'Patient');
        $lastName = $payload['last_name'] ?? (count($nameParts) > 1 ? implode(' ', array_slice($nameParts, 1)) : 'User');

        PatientProfile::firstOrCreate(
            ['user_id' => $user->id],
            [
                'first_name' => $firstName,
                'last_name' => $lastName,
            ]
        );

        MedicalRecord::firstOrCreate(
            ['patient_id' => $user->id],
            [
                'age' => null,
                'groupe_sanguin' => null,
                'general_info' => null,
                'allergies' => [],
                'maladies_chroniques' => [],
                'vaccins' => [],
                'medical_history' => [],
                'current_treatments' => [],
                'antecedents' => [],
                'treatments' => [],
            ]
        );
    }
}
