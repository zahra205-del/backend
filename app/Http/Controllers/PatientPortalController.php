<?php

namespace App\Http\Controllers;

use App\Models\Analyse;
use App\Models\Appointment;
use App\Models\MedicalRecord;
use App\Models\Ordonnance;
use App\Models\User;
use App\Notifications\DoctorModuleNotification;
use App\Services\Biometric\AiFaceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class PatientPortalController extends Controller
{
    private const SENSITIVE_ACCESS_PURPOSE = 'patient_sensitive_access';

    public function __construct(private readonly AiFaceService $aiFaceService)
    {
    }

    public function portalData(Request $request): JsonResponse
    {
        $patient = $request->user();

        if ($patient->role !== 'patient') {
            return response()->json(['message' => 'Acces reserve aux patients.'], 403);
        }

        $dossier = MedicalRecord::firstOrCreate(
            ['patient_id' => $patient->id],
            [
                'age' => null,
                'groupe_sanguin' => null,
                'general_info' => null,
                'allergies' => [],
                'maladies_chroniques' => [],
                'antecedents' => [],
                'vaccins' => [],
                'medical_history' => [],
                'current_treatments' => [],
                'treatments' => [],
            ]
        );

        $doctors = User::query()
            ->where('role', 'medecin')
            ->with('medecinProfile.specialite:id,nom')
            ->orderBy('name')
            ->get();

        $specialites = $doctors
            ->map(fn (User $doctor) => $doctor->medecinProfile?->specialite?->nom ?? 'Generaliste')
            ->filter()
            ->unique()
            ->values();

        $medecins = $doctors->map(function (User $doctor): array {
            return [
                'id' => $doctor->id,
                'nom' => $doctor->name,
                'specialite' => $doctor->medecinProfile?->specialite?->nom ?? 'Generaliste',
                'disponibilites' => $doctor->medecinProfile?->disponibilites ?? [],
            ];
        });

        $rendezVous = Appointment::query()
            ->where('patient_id', $patient->id)
            ->with('doctor.medecinProfile.specialite:id,nom')
            ->orderByDesc('appointment_at')
            ->get()
            ->map(function (Appointment $rdv): array {
                return [
                    'id' => sprintf('RDV-%04d', $rdv->id),
                    'specialite' => $rdv->doctor?->medecinProfile?->specialite?->nom ?? 'Generaliste',
                    'medecin' => $rdv->doctor?->name,
                    'date' => optional($rdv->appointment_at)->format('Y-m-d'),
                    'heure' => optional($rdv->appointment_at)->format('H:i'),
                    'statut' => $rdv->status,
                    'motif' => $rdv->reason,
                ];
            });

        return response()->json([
            'specialites' => $specialites,
            'medecins' => $medecins,
            'dossierMedical' => [
                'patientId' => $patient->id,
                'age' => $dossier->age,
                'groupeSanguin' => $dossier->groupe_sanguin,
                'allergies' => [],
                'maladiesChroniques' => [],
                'antecedents' => [],
                'vaccins' => [],
            ],
            'ordonnances' => [],
            'analyses' => [],
            'rendezVous' => $rendezVous,
        ]);
    }

    public function verifyMedicalAccessFace(Request $request): JsonResponse
    {
        $patient = $request->user();

        if ($patient->role !== 'patient') {
            return response()->json(['message' => 'Acces reserve aux patients.'], 403);
        }

        if (! $patient->biometric_enabled || empty($patient->face_embedding)) {
            return response()->json(['message' => 'Face ID non active pour ce compte.'], 422);
        }

        $validated = $request->validate([
            'face_probe' => ['required', 'string', 'min:40'],
        ]);

        $embedding = json_decode((string) $patient->face_embedding, true);

        if (! is_array($embedding) || $embedding === []) {
            return response()->json(['message' => 'Profil biometrique invalide.'], 422);
        }

        $verifyResult = $this->aiFaceService->verify(
            $validated['face_probe'],
            [[
                'user_id' => $patient->id,
                'embedding' => $embedding,
            ]],
            null,
            self::SENSITIVE_ACCESS_PURPOSE,
        );

        $provider = (string) ($verifyResult['provider'] ?? '');
        $usingFallbackProvider = str_contains(strtolower($provider), 'fallback');
        $allowDevFallback = app()->environment('local')
            && (bool) config('app.debug')
            && (bool) config('biometric.sensitive.allow_dev_fallback', false);

        if ($usingFallbackProvider && ! $allowDevFallback) {
            return response()->json([
                'message' => 'Face ID reel indisponible. Verification sensible refusee sans modele reel.',
                'provider' => $provider,
            ], 503);
        }

        if (! ($verifyResult['matched'] ?? false) || (int) ($verifyResult['user_id'] ?? 0) !== (int) $patient->id) {
            return response()->json([
                'message' => 'Verification Face ID echouee.',
                'score' => $verifyResult['score'] ?? null,
            ], 401);
        }

        $ttlSeconds = max(60, (int) config('biometric.tokens.ttl', 120));
        $unlockToken = Str::random(72);
        $unlockHash = hash('sha256', $unlockToken);

        Cache::put(
            $this->sensitiveAccessCacheKey($patient->id, $unlockHash),
            ['issued_at' => now()->toIso8601String()],
            now()->addSeconds($ttlSeconds),
        );

        return response()->json([
            'message' => 'Acces medical sensible deverrouille.',
            'unlock_token' => $unlockToken,
            'expires_in' => $ttlSeconds,
        ]);
    }

    public function medicalData(Request $request): JsonResponse
    {
        $patient = $request->user();

        if ($patient->role !== 'patient') {
            return response()->json(['message' => 'Acces reserve aux patients.'], 403);
        }

        $unlockToken = (string) ($request->header('X-Sensitive-Unlock') ?: $request->query('unlock_token', ''));

        if ($unlockToken === '') {
            return response()->json(['message' => 'Verification Face ID requise pour le dossier medical.'], 403);
        }

        $unlockHash = hash('sha256', $unlockToken);
        $cacheKey = $this->sensitiveAccessCacheKey($patient->id, $unlockHash);

        if (! Cache::has($cacheKey)) {
            return response()->json(['message' => 'Acces sensible expire ou invalide.'], 403);
        }

        $dossier = MedicalRecord::firstOrCreate(
            ['patient_id' => $patient->id],
            [
                'age' => null,
                'groupe_sanguin' => null,
                'general_info' => null,
                'allergies' => [],
                'maladies_chroniques' => [],
                'antecedents' => [],
                'vaccins' => [],
                'medical_history' => [],
                'current_treatments' => [],
                'treatments' => [],
            ]
        );

        $ordonnances = Ordonnance::query()
            ->where('patient_id', $patient->id)
            ->with(['medecin:id,nom', 'lignes.product:id,name,unit'])
            ->orderByDesc('date')
            ->get()
            ->map(function (Ordonnance $ordonnance): array {
                return [
                    'id' => sprintf('ORD-%04d', $ordonnance->id),
                    'date' => $ordonnance->date,
                    'medecin' => $ordonnance->medecin?->nom ?? 'Non assigne',
                    'details' => $ordonnance->details,
                    'lignes' => $ordonnance->lignes->map(function ($ligne): array {
                        return [
                            'id' => $ligne->id,
                            'produit_id' => $ligne->product_id,
                            'produit' => $ligne->product?->name ?? $ligne->product_label,
                            'posologie' => $ligne->posologie,
                            'quantite' => $ligne->quantite,
                            'duree' => $ligne->duree,
                            'instructions' => $ligne->instructions,
                        ];
                    })->values(),
                ];
            });

        $analyses = Analyse::query()
            ->where('patient_id', $patient->id)
            ->orderByDesc('date')
            ->get()
            ->map(function (Analyse $analyse): array {
                return [
                    'id' => sprintf('ANL-%04d', $analyse->id),
                    'document_type' => $analyse->document_type,
                    'type' => $analyse->type,
                    'date' => $analyse->date,
                    'statut' => $analyse->statut,
                ];
            });

        return response()->json([
            'dossierMedical' => [
                'patientId' => $patient->id,
                'age' => $dossier->age,
                'groupeSanguin' => $dossier->groupe_sanguin,
                'allergies' => $dossier->allergies ?? [],
                'maladiesChroniques' => $dossier->maladies_chroniques ?? [],
                'antecedents' => $dossier->antecedents ?? [],
                'vaccins' => $dossier->vaccins ?? [],
            ],
            'ordonnances' => $ordonnances,
            'analyses' => $analyses,
        ]);
    }

    public function storeAppointment(Request $request): JsonResponse
    {
        $patient = $request->user();

        if ($patient->role !== 'patient') {
            return response()->json(['message' => 'Acces reserve aux patients.'], 403);
        }

        $validated = $request->validate([
            'specialite' => ['required', 'string'],
            'medecin_id' => ['required', 'exists:users,id'],
            'date' => ['required', 'date'],
            'heure' => ['required', 'date_format:H:i'],
            'motif' => ['required', 'string', 'max:2000'],
        ]);

        $medecin = User::query()
            ->where('role', 'medecin')
            ->with('medecinProfile.specialite:id,nom')
            ->findOrFail($validated['medecin_id']);

        $doctorSpecialite = $medecin->medecinProfile?->specialite?->nom ?? 'Generaliste';

        if ($doctorSpecialite !== $validated['specialite']) {
            return response()->json([
                'message' => 'Le medecin choisi ne correspond pas a la specialite selectionnee.',
            ], 422);
        }

        $appointmentAt = sprintf('%s %s:00', $validated['date'], $validated['heure']);

        $rdv = Appointment::create([
            'patient_id' => $patient->id,
            'doctor_id' => $medecin->id,
            'appointment_at' => $appointmentAt,
            'reason' => $validated['motif'],
            'status' => 'scheduled',
        ]);

        $notification = new DoctorModuleNotification(
            event: 'appointment_created',
            title: 'Rendez-vous cree',
            message: "Un rendez-vous a ete planifie avec {$medecin->name}.",
            payload: [
                'appointment_id' => $rdv->id,
                'patient_id' => $patient->id,
                'doctor_id' => $medecin->id,
            ],
        );

        $patient->notify($notification);
        $medecin->notify($notification);

        return response()->json([
            'message' => 'Rendez-vous cree avec succes.',
            'rendezVous' => [
                'id' => sprintf('RDV-%04d', $rdv->id),
                'specialite' => $doctorSpecialite,
                'medecin' => $medecin->name,
                'date' => optional($rdv->appointment_at)->format('Y-m-d'),
                'heure' => optional($rdv->appointment_at)->format('H:i'),
                'statut' => $rdv->status,
                'motif' => $rdv->reason,
            ],
        ], 201);
    }

    private function sensitiveAccessCacheKey(int $patientId, string $unlockHash): string
    {
        return sprintf('patient_sensitive_access:%d:%s', $patientId, $unlockHash);
    }
}
