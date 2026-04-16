<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Role;
use App\Models\MedicalRecord;
use App\Models\PatientProfile;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'first_name' => ['required', 'string', 'max:120'],
            'last_name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $user = User::create([
            'name' => trim($validated['first_name'].' '.$validated['last_name']),
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => 'patient',
            'is_active' => true,
        ]);

        $role = Role::query()->where('name', 'patient')->first();
        if ($role) {
            $user->roles()->syncWithoutDetaching([$role->id]);
        }

        PatientProfile::firstOrCreate(
            ['user_id' => $user->id],
            [
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'],
                'phone' => $validated['phone'] ?? null,
            ]
        );

        MedicalRecord::firstOrCreate(
            ['patient_id' => $user->id],
            [
                'age' => null,
                'groupe_sanguin' => null,
                'general_info' => null,
                'antecedents' => [],
                'allergies' => [],
                'maladies_chroniques' => [],
                'vaccins' => [],
                'treatments' => [],
                'medical_history' => [],
                'current_treatments' => [],
            ]
        );

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => $user->load(['patientProfile', 'medicalRecord', 'roles:id,name,label']),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            AuditLog::create([
                'user_id' => $user?->id,
                'action' => 'login_failed',
                'auditable_type' => User::class,
                'auditable_id' => $user?->id,
                'meta' => [
                    'email' => $validated['email'],
                    'ip' => $request->ip(),
                ],
            ]);

            throw ValidationException::withMessages([
                'email' => ['Email ou mot de passe invalide.'],
            ]);
        }

        if (! $user->is_active) {
            AuditLog::create([
                'user_id' => $user->id,
                'action' => 'security_error',
                'auditable_type' => User::class,
                'auditable_id' => $user->id,
                'meta' => [
                    'reason' => 'inactive_account_login_attempt',
                    'ip' => $request->ip(),
                ],
            ]);

            throw ValidationException::withMessages([
                'email' => ['Compte desactive. Contactez un administrateur.'],
            ]);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'login_success',
            'auditable_type' => User::class,
            'auditable_id' => $user->id,
            'meta' => ['ip' => $request->ip()],
        ]);

        return response()->json([
            'access_token' => $token,
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
        ]);
    }

    public function user(Request $request): JsonResponse
    {
        return response()->json($request->user());
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Deconnexion reussie.',
        ]);
    }
}
