<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePatientOrientationRequest;
use App\Http\Requests\UpdatePatientOrientationStatusRequest;
use App\Models\PatientOrientation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReceptionOrientationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));
        $service = trim((string) $request->query('service', ''));
        $perPage = max(1, min(100, (int) $request->query('per_page', 10)));

        $orientations = PatientOrientation::query()
            ->with([
                'patient:id,name,email',
                'receptionist:id,name,email',
                'doctor:id,name,email',
            ])
            ->when($status !== '', function ($query) use ($status): void {
                $query->where('status', $status);
            })
            ->when($service !== '', function ($query) use ($service): void {
                $query->where('target_service', 'like', "%{$service}%");
            })
            ->when($search !== '', function ($query) use ($search): void {
                $query->whereHas('patient', function ($patientQuery) use ($search): void {
                    $patientQuery->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest('oriented_at')
            ->paginate($perPage);

        return response()->json($orientations);
    }

    public function store(StorePatientOrientationRequest $request): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $validated = $request->validated();

        $patient = User::query()
            ->where('role', 'patient')
            ->findOrFail($validated['patient_id']);

        if (! empty($validated['doctor_id'])) {
            $doctorExists = User::query()
                ->where('role', 'medecin')
                ->where('id', $validated['doctor_id'])
                ->exists();

            if (! $doctorExists) {
                return response()->json(['message' => 'Le doctor_id doit appartenir a un medecin.'], 422);
            }
        }

        $orientation = PatientOrientation::create([
            'patient_id' => $patient->id,
            'receptionist_id' => $actor->id,
            'doctor_id' => $validated['doctor_id'] ?? null,
            'target_service' => $validated['target_service'],
            'priority' => $validated['priority'] ?? 'normal',
            'status' => $validated['status'] ?? 'pending',
            'orientation_notes' => $validated['orientation_notes'] ?? null,
            'availability_snapshot' => $validated['availability_snapshot'] ?? null,
            'oriented_at' => $validated['oriented_at'] ?? now(),
        ]);

        return response()->json([
            'message' => 'Orientation enregistree avec succes.',
            'data' => $orientation->load([
                'patient:id,name,email',
                'receptionist:id,name,email',
                'doctor:id,name,email',
            ]),
        ], 201);
    }

    public function updateStatus(UpdatePatientOrientationStatusRequest $request, int $id): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $orientation = PatientOrientation::findOrFail($id);
        $validated = $request->validated();

        $orientation->status = $validated['status'];

        if (array_key_exists('orientation_notes', $validated)) {
            $orientation->orientation_notes = $validated['orientation_notes'];
        }

        $orientation->save();

        return response()->json([
            'message' => 'Statut orientation mis a jour.',
            'data' => $orientation->load([
                'patient:id,name,email',
                'receptionist:id,name,email',
                'doctor:id,name,email',
            ]),
        ]);
    }

    public function availabilities(Request $request): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $services = User::query()
            ->where('role', 'medecin')
            ->with('medecinProfile.specialite:id,nom')
            ->orderBy('name')
            ->get()
            ->groupBy(function (User $doctor): string {
                return $doctor->medecinProfile?->specialite?->nom ?? 'Generaliste';
            })
            ->map(function ($items, $serviceName): array {
                return [
                    'service' => $serviceName,
                    'doctors' => $items->map(function (User $doctor): array {
                        return [
                            'id' => $doctor->id,
                            'name' => $doctor->name,
                            'slots' => $doctor->medecinProfile?->disponibilites ?? [],
                        ];
                    })->values()->all(),
                ];
            })
            ->values();

        return response()->json([
            'data' => $services,
        ]);
    }
}
