<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePatientRequest;
use App\Http\Requests\UpdateMedicalRecordRequest;
use App\Http\Requests\UpdatePatientRequest;
use App\Models\Analyse;
use App\Models\AuditLog;
use App\Models\MedicalRecord;
use App\Models\PatientProfile;
use App\Models\Role;
use App\Models\User;
use App\Notifications\DoctorModuleNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class PatientController extends Controller
{
    private const ACCESS_DENIED_MESSAGE = 'Acces refuse.';

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $search = trim((string) $request->query('search', ''));
        $perPage = max(1, min(100, (int) $request->query('per_page', 10)));

        if (in_array($user->role, ['admin', 'receptionniste'], true)) {
            $query = User::query()->where('role', 'patient');
        } elseif ($user->role === 'medecin') {
            $query = $user->doctorPatients()->select('users.*');
        } else {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        $query->with(['patientProfile', 'medicalRecord'])
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($nested) use ($search): void {
                    $nested->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhereHas('patientProfile', function ($profileQ) use ($search): void {
                            $profileQ->where('phone', 'like', "%{$search}%")
                                ->orWhere('first_name', 'like', "%{$search}%")
                                ->orWhere('last_name', 'like', "%{$search}%");
                        });
                });
            })
            ->orderBy('name');

        $patients = $query->paginate($perPage)->through(function (User $patient): array {
            return [
                'id' => $patient->id,
                'name' => $patient->name,
                'email' => $patient->email,
                'first_name' => $patient->patientProfile?->first_name,
                'last_name' => $patient->patientProfile?->last_name,
                'phone' => $patient->patientProfile?->phone,
                'gender' => $patient->patientProfile?->gender,
                'date_of_birth' => $patient->patientProfile?->date_of_birth,
            ];
        });

        return response()->json($patients);
    }

    public function store(StorePatientRequest $request): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Seuls admin et receptionniste peuvent creer un patient.'], 403);
        }

        $validated = $request->validated();

        if (! empty($validated['doctor_id'])) {
            $doctorExists = User::query()
                ->where('role', 'medecin')
                ->where('id', $validated['doctor_id'])
                ->exists();

            if (! $doctorExists) {
                return response()->json(['message' => 'Le doctor_id doit appartenir a un medecin.'], 422);
            }
        }

        $user = User::create([
            'name' => trim($validated['first_name'].' '.$validated['last_name']),
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => 'patient',
        ]);

        $patientRole = Role::query()->where('name', 'patient')->first();
        if ($patientRole) {
            $user->roles()->syncWithoutDetaching([$patientRole->id]);
        }

        $profile = PatientProfile::create([
            'user_id' => $user->id,
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'date_of_birth' => $validated['date_of_birth'] ?? null,
            'gender' => $validated['gender'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'address' => $validated['address'] ?? null,
            'emergency_contact' => $validated['emergency_contact'] ?? null,
        ]);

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
                'treatments' => [],
                'antecedents' => [],
            ]
        );

        if (! empty($validated['doctor_id'])) {
            User::findOrFail($validated['doctor_id'])
                ->doctorPatients()
                ->syncWithoutDetaching([
                    $user->id => ['attached_at' => now()],
                ]);
        }

        AuditLog::create([
            'user_id' => $actor->id,
            'action' => 'patient_created',
            'auditable_type' => User::class,
            'auditable_id' => $user->id,
            'meta' => [
                'email' => $user->email,
                'first_name' => $profile->first_name,
                'last_name' => $profile->last_name,
            ],
        ]);

        $actor->notify(new DoctorModuleNotification(
            event: 'new_patient',
            title: 'Nouveau patient cree',
            message: "Le patient {$user->name} a ete cree.",
            payload: ['patient_id' => $user->id],
        ));

        return response()->json([
            'message' => 'Patient cree avec succes.',
            'data' => $user->load(['patientProfile', 'medicalRecord']),
        ], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $actor = $request->user();
        $patient = User::query()->where('role', 'patient')->findOrFail($id);

        if ($actor->role === 'medecin') {
            $linked = $actor->doctorPatients()->where('users.id', $id)->exists();

            if (! $linked) {
                return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
            }
        } elseif (! in_array($actor->role, ['admin', 'receptionniste'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        $patient->load([
            'patientProfile',
            'medicalRecord',
            'consultationsAsPatient' => function ($query) use ($actor): void {
                if ($actor->role === 'medecin') {
                    $query->where('doctor_id', $actor->id);
                }

                $query->latest('consultation_date');
            },
            'appointmentsAsPatient' => function ($query) use ($actor): void {
                if ($actor->role === 'medecin') {
                    $query->where('doctor_id', $actor->id);
                }

                $query->latest('appointment_at');
            },
            'admissions' => fn ($query) => $query->latest('admitted_at'),
        ]);

        $analyses = Analyse::query()
            ->where('patient_id', $patient->id)
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->get()
            ->map(function (Analyse $analyse) use ($request): array {
                return [
                    'id' => $analyse->id,
                    'document_type' => $analyse->document_type,
                    'type' => $analyse->type,
                    'date' => $analyse->date?->toDateString(),
                    'statut' => $analyse->statut,
                    'notes' => $analyse->notes,
                    'file_name' => $analyse->scan_original_name,
                    'file_mime' => $analyse->scan_mime,
                    'file_url' => $this->resolveScanUrl($request, $analyse->scan_path),
                    'uploaded_at' => $analyse->created_at?->toDateTimeString(),
                ];
            });

        return response()->json([
            'data' => [
                'id' => $patient->id,
                'name' => $patient->name,
                'email' => $patient->email,
                'profile' => $patient->patientProfile,
                'medical_record' => $patient->medicalRecord,
                'consultations' => $patient->consultationsAsPatient,
                'appointments' => $patient->appointmentsAsPatient,
                'admissions' => $patient->admissions,
                'analyses' => $analyses,
            ],
        ]);
    }

    public function storeAnalysisScan(Request $request, int $id): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        if ($actor->role === 'medecin' && ! $actor->doctorPatients()->where('users.id', $id)->exists()) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        $patient = User::query()->where('role', 'patient')->findOrFail($id);

        $validated = $request->validate([
            'document_type' => ['required', Rule::in(['analyse', 'radio'])],
            'type' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date'],
            'statut' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:4000'],
            'scan_file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
        ]);

        $file = $request->file('scan_file');
        $storedPath = $file->store("patient-scans/{$patient->id}", 'public');

        $analyse = Analyse::create([
            'patient_id' => $patient->id,
            'document_type' => $validated['document_type'],
            'type' => $validated['type'],
            'date' => $validated['date'],
            'statut' => $validated['statut'] ?? 'Disponible',
            'notes' => $validated['notes'] ?? null,
            'scan_path' => $storedPath,
            'scan_original_name' => $file->getClientOriginalName(),
            'scan_mime' => $file->getClientMimeType(),
            'uploaded_by' => $actor->id,
        ]);

        AuditLog::create([
            'user_id' => $actor->id,
            'action' => 'patient_scan_uploaded',
            'auditable_type' => Analyse::class,
            'auditable_id' => $analyse->id,
            'meta' => [
                'patient_id' => $patient->id,
                'document_type' => $analyse->document_type,
                'type' => $analyse->type,
            ],
        ]);

        return response()->json([
            'message' => 'Scan ajoute au dossier patient.',
            'data' => [
                'id' => $analyse->id,
                'document_type' => $analyse->document_type,
                'type' => $analyse->type,
                'date' => $analyse->date?->toDateString(),
                'statut' => $analyse->statut,
                'notes' => $analyse->notes,
                'file_name' => $analyse->scan_original_name,
                'file_mime' => $analyse->scan_mime,
                'file_url' => $this->resolveScanUrl($request, $analyse->scan_path),
                'uploaded_at' => $analyse->created_at?->toDateTimeString(),
            ],
        ], 201);
    }

    public function updateAnalysisScan(Request $request, int $patientId, int $analysisId): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        if ($actor->role === 'medecin' && ! $actor->doctorPatients()->where('users.id', $patientId)->exists()) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        $patient = User::query()->where('role', 'patient')->findOrFail($patientId);
        $analyse = Analyse::query()->where('patient_id', $patient->id)->findOrFail($analysisId);

        $validated = $request->validate([
            'document_type' => ['required', Rule::in(['analyse', 'radio'])],
            'type' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date'],
            'statut' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:4000'],
            'scan_file' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
        ]);

        $newFile = $request->file('scan_file');
        if ($newFile) {
            if ($analyse->scan_path) {
                Storage::disk('public')->delete($analyse->scan_path);
            }

            $analyse->scan_path = $newFile->store("patient-scans/{$patient->id}", 'public');
            $analyse->scan_original_name = $newFile->getClientOriginalName();
            $analyse->scan_mime = $newFile->getClientMimeType();
        }

        $analyse->fill([
            'document_type' => $validated['document_type'],
            'type' => $validated['type'],
            'date' => $validated['date'],
            'statut' => $validated['statut'] ?? $analyse->statut,
            'notes' => $validated['notes'] ?? $analyse->notes,
        ]);
        $analyse->save();

        AuditLog::create([
            'user_id' => $actor->id,
            'action' => 'patient_scan_updated',
            'auditable_type' => Analyse::class,
            'auditable_id' => $analyse->id,
            'meta' => [
                'patient_id' => $patient->id,
                'document_type' => $analyse->document_type,
                'type' => $analyse->type,
            ],
        ]);

        return response()->json([
            'message' => 'Scan mis a jour avec succes.',
            'data' => [
                'id' => $analyse->id,
                'document_type' => $analyse->document_type,
                'type' => $analyse->type,
                'date' => $analyse->date?->toDateString(),
                'statut' => $analyse->statut,
                'notes' => $analyse->notes,
                'file_name' => $analyse->scan_original_name,
                'file_mime' => $analyse->scan_mime,
                'file_url' => $this->resolveScanUrl($request, $analyse->scan_path),
                'uploaded_at' => $analyse->created_at?->toDateTimeString(),
            ],
        ]);
    }

    private function resolveScanUrl(Request $request, ?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        $baseUrl = rtrim($request->getSchemeAndHttpHost(), '/');

        return $baseUrl.'/storage/'.ltrim($path, '/');
    }

    public function update(UpdatePatientRequest $request, int $id): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin', 'receptionniste'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        if ($actor->role === 'medecin' && ! $actor->doctorPatients()->where('users.id', $id)->exists()) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        $patient = User::query()->where('role', 'patient')->findOrFail($id);
        $validated = $request->validated();

        if (array_key_exists('email', $validated)) {
            $request->validate([
                'email' => ['email', Rule::unique('users', 'email')->ignore($patient->id)],
            ]);
            $patient->email = $validated['email'];
        }

        $first = $validated['first_name'] ?? $patient->patientProfile?->first_name ?? '';
        $last = $validated['last_name'] ?? $patient->patientProfile?->last_name ?? '';
        $patient->name = trim($first.' '.$last);
        $patient->save();

        $profile = PatientProfile::firstOrCreate(
            ['user_id' => $patient->id],
            [
                'first_name' => $first,
                'last_name' => $last,
            ]
        );

        $profile->fill([
            'first_name' => $validated['first_name'] ?? $profile->first_name,
            'last_name' => $validated['last_name'] ?? $profile->last_name,
            'date_of_birth' => $validated['date_of_birth'] ?? $profile->date_of_birth,
            'gender' => $validated['gender'] ?? $profile->gender,
            'phone' => $validated['phone'] ?? $profile->phone,
            'address' => $validated['address'] ?? $profile->address,
            'emergency_contact' => $validated['emergency_contact'] ?? $profile->emergency_contact,
        ]);
        $profile->save();

        return response()->json([
            'message' => 'Patient mis a jour avec succes.',
            'data' => $patient->load('patientProfile'),
        ]);
    }

    public function updateMedicalRecord(UpdateMedicalRecordRequest $request, int $id): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        if ($actor->role === 'medecin' && ! $actor->doctorPatients()->where('users.id', $id)->exists()) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        $record = MedicalRecord::firstOrCreate(
            ['patient_id' => $id],
            [
                'age' => null,
                'groupe_sanguin' => null,
                'general_info' => null,
                'allergies' => [],
                'maladies_chroniques' => [],
                'vaccins' => [],
                'medical_history' => [],
                'current_treatments' => [],
                'treatments' => [],
                'antecedents' => [],
            ]
        );

        $validated = $request->validated();

        $record->fill([
            'age' => $validated['age'] ?? $record->age,
            'groupe_sanguin' => $validated['groupe_sanguin'] ?? $record->groupe_sanguin,
            'general_info' => $validated['general_info'] ?? $record->general_info,
            'allergies' => $validated['allergies'] ?? $record->allergies,
            'maladies_chroniques' => $validated['maladies_chroniques'] ?? $record->maladies_chroniques,
            'vaccins' => $validated['vaccins'] ?? $record->vaccins,
            'medical_history' => $validated['medical_history'] ?? $record->medical_history,
            'antecedents' => $validated['antecedents'] ?? $validated['medical_history'] ?? $record->antecedents,
            'current_treatments' => $validated['current_treatments'] ?? $record->current_treatments,
            'treatments' => $validated['treatments'] ?? $validated['current_treatments'] ?? $record->treatments,
        ]);
        $record->save();

        AuditLog::create([
            'user_id' => $actor->id,
            'action' => 'medical_record_updated',
            'auditable_type' => MedicalRecord::class,
            'auditable_id' => $record->id,
            'meta' => ['patient_id' => $id],
        ]);

        return response()->json([
            'message' => 'Dossier medical mis a jour avec succes.',
            'data' => $record,
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $actor = $request->user();

        if ($actor->role !== 'admin') {
            return response()->json(['message' => 'Seul un admin peut supprimer un patient.'], 403);
        }

        $patient = User::query()->where('role', 'patient')->findOrFail($id);
        $patient->delete();

        return response()->json([
            'message' => 'Patient supprime avec succes.',
        ]);
    }

    public function destroyAnalysisScan(Request $request, int $patientId, int $analysisId): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        if ($actor->role === 'medecin' && ! $actor->doctorPatients()->where('users.id', $patientId)->exists()) {
            return response()->json(['message' => self::ACCESS_DENIED_MESSAGE], 403);
        }

        $patient = User::query()->where('role', 'patient')->findOrFail($patientId);
        $analyse = Analyse::query()->where('patient_id', $patient->id)->findOrFail($analysisId);

        if ($analyse->scan_path) {
            Storage::disk('public')->delete($analyse->scan_path);
        }

        $analyse->delete();

        AuditLog::create([
            'user_id' => $actor->id,
            'action' => 'patient_scan_deleted',
            'auditable_type' => Analyse::class,
            'auditable_id' => $analysisId,
            'meta' => [
                'patient_id' => $patient->id,
            ],
        ]);

        return response()->json([
            'message' => 'Scan supprime avec succes.',
        ]);
    }
}
