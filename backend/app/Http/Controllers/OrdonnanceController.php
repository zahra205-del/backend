<?php

namespace App\Http\Controllers;

use App\Models\Medecin;
use App\Models\Ordonnance;
use App\Models\OrdonnanceLigne;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrdonnanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $actor = $request->user();
        $status = trim((string) $request->query('status', ''));
        $patientId = (int) $request->query('patient_id', 0);
        $perPage = max(1, min(100, (int) $request->query('per_page', 15)));

        $query = Ordonnance::query()->with([
            'patient:id,name,email',
            'medecin:id,user_id,nom',
            'medecin.user:id,name,email',
            'consultation:id,consultation_date',
            'lignes.product:id,name,unit',
            'validator:id,name,email',
        ])->latest('date');

        if ($actor->role === 'patient') {
            $query->where('patient_id', $actor->id);
        } elseif ($actor->role === 'medecin') {
            $query->whereHas('medecin', function ($doctorQuery) use ($actor): void {
                $doctorQuery->where('user_id', $actor->id);
            });
        }

        $query->when($status !== '', fn ($q) => $q->where('status', $status));
        $query->when($patientId > 0, fn ($q) => $q->where('patient_id', $patientId));

        return response()->json($query->paginate($perPage));
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $actor = $request->user();

        $ordonnance = Ordonnance::query()
            ->with([
                'patient:id,name,email',
                'medecin:id,user_id,nom',
                'medecin.user:id,name,email',
                'consultation:id,consultation_date',
                'lignes.product:id,name,unit',
                'validator:id,name,email',
            ])
            ->findOrFail($id);

        if ($actor->role === 'patient' && $ordonnance->patient_id !== $actor->id) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        if ($actor->role === 'medecin' && $ordonnance->medecin?->user_id !== $actor->id) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        return response()->json(['data' => $ordonnance]);
    }

    public function store(Request $request): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $validated = $request->validate([
            'patient_id' => ['required', 'integer', 'exists:users,id'],
            'consultation_id' => ['nullable', 'integer', 'exists:consultations,id'],
            'medecin_id' => ['nullable', 'integer', 'exists:medecins,id'],
            'date' => ['nullable', 'date'],
            'details' => ['nullable', 'string', 'max:5000'],
            'lignes' => ['required', 'array', 'min:1'],
            'lignes.*.produit_id' => ['nullable', 'integer', 'exists:pharmacy_products,id'],
            'lignes.*.produit_label' => ['nullable', 'string', 'max:180'],
            'lignes.*.posologie' => ['nullable', 'string', 'max:255'],
            'lignes.*.quantite' => ['required', 'numeric', 'gt:0'],
            'lignes.*.duree' => ['nullable', 'string', 'max:120'],
            'lignes.*.instructions' => ['nullable', 'string', 'max:1000'],
        ]);

        $medecinId = $validated['medecin_id'] ?? null;
        if ($actor->role === 'medecin') {
            $doctorProfile = Medecin::query()->where('user_id', $actor->id)->first();
            if (! $doctorProfile) {
                return response()->json(['message' => 'Profil medecin introuvable.'], 422);
            }
            $medecinId = $doctorProfile->id;
        }

        $ordonnance = DB::transaction(function () use ($validated, $medecinId): Ordonnance {
            $ordonnance = Ordonnance::create([
                'patient_id' => $validated['patient_id'],
                'medecin_id' => $medecinId,
                'consultation_id' => $validated['consultation_id'] ?? null,
                'date' => $validated['date'] ?? now()->toDateString(),
                'details' => $validated['details'] ?? null,
                'status' => 'pending',
            ]);

            foreach ($validated['lignes'] as $ligne) {
                if (empty($ligne['produit_id']) && empty($ligne['produit_label'])) {
                    continue;
                }

                OrdonnanceLigne::create([
                    'ordonnance_id' => $ordonnance->id,
                    'product_id' => $ligne['produit_id'] ?? null,
                    'product_label' => $ligne['produit_label'] ?? null,
                    'posologie' => $ligne['posologie'] ?? null,
                    'quantite' => $ligne['quantite'],
                    'quantite_dispensee' => 0,
                    'duree' => $ligne['duree'] ?? null,
                    'instructions' => $ligne['instructions'] ?? null,
                ]);
            }

            return $ordonnance;
        });

        return response()->json([
            'message' => 'Ordonnance creee avec succes.',
            'data' => $ordonnance->load([
                'patient:id,name,email',
                'medecin:id,user_id,nom',
                'lignes.product:id,name,unit',
            ]),
        ], 201);
    }
}
