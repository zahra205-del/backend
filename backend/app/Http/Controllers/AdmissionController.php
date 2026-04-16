<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAdmissionRequest;
use App\Http\Requests\UpdateAdmissionStatusRequest;
use App\Models\Admission;
use App\Models\AdmissionBedHistory;
use App\Models\AuditLog;
use App\Models\Bed;
use App\Models\User;
use App\Notifications\DoctorModuleNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdmissionController extends Controller
{
    private const ACCESS_DENIED = 'Acces refuse.';

    public function index(Request $request): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin', 'receptionniste'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED], 403);
        }

        $status = trim((string) $request->query('status', ''));
        $search = trim((string) $request->query('search', ''));
        $perPage = max(1, min(100, (int) $request->query('per_page', 10)));

        $query = Admission::query()
            ->with(['patient:id,name,email', 'service:id,name', 'room:id,room_number', 'bed:id,bed_letter,room_id'])
            ->when($status !== '', function ($q) use ($status): void {
                $q->where('status', $status);
            })
            ->when($search !== '', function ($q) use ($search): void {
                $q->whereHas('patient', function ($patientQ) use ($search): void {
                    $patientQ->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest('admitted_at');

        if ($actor->role === 'medecin') {
            $query->whereHas('patient.patientDoctors', function ($doctorQ) use ($actor): void {
                $doctorQ->where('users.id', $actor->id);
            });
        }

        return response()->json($query->paginate($perPage));
    }

    public function store(StoreAdmissionRequest $request): JsonResponse
    {
        $actor = $request->user();
        $validated = $request->validated();

        if (! in_array($actor->role, ['admin', 'medecin', 'receptionniste'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED], 403);
        }

        $patient = User::query()->where('role', 'patient')->findOrFail($validated['patient_id']);

        if ($actor->role === 'medecin') {
            $linked = $actor->doctorPatients()->where('users.id', $patient->id)->exists();

            if (! $linked) {
                $actor->doctorPatients()->syncWithoutDetaching([
                    $patient->id => ['attached_at' => now()],
                ]);
            }
        }

        $admission = DB::transaction(function () use ($validated, $patient): Admission {
            $bedId = $validated['bed_id'] ?? null;
            $roomId = $validated['room_id'] ?? null;
            $serviceId = $validated['service_id'] ?? null;

            if ($bedId) {
                $bed = Bed::query()->with('room')->lockForUpdate()->findOrFail($bedId);

                if (! $bed->isAvailable()) {
                    throw ValidationException::withMessages([
                        'bed_id' => 'Le lit selectionne est indisponible.',
                    ]);
                }

                $roomId = $bed->room_id;
                $serviceId = $bed->service_id;
                $bed->markAsOccupied();
            }

            $admission = Admission::create([
                'patient_id' => $patient->id,
                'service_id' => $serviceId,
                'room_id' => $roomId,
                'bed_id' => $bedId,
                'admitted_at' => $validated['admitted_at'] ?? now(),
                'status' => $validated['status'] ?? 'admitted',
            ]);

            if ($bedId) {
                AdmissionBedHistory::create([
                    'admission_id' => $admission->id,
                    'bed_id' => $bedId,
                    'admitted_to_bed_at' => $admission->admitted_at,
                ]);
            }

            return $admission;
        });

        AuditLog::create([
            'user_id' => $actor->id,
            'action' => 'admission_created',
            'auditable_type' => Admission::class,
            'auditable_id' => $admission->id,
            'meta' => [
                'patient_id' => $patient->id,
                'status' => $admission->status,
            ],
        ]);

        $notification = new DoctorModuleNotification(
            event: 'admission_created',
            title: 'Nouvelle admission',
            message: "Le patient {$patient->name} a ete admis.",
            payload: [
                'patient_id' => $patient->id,
                'admission_id' => $admission->id,
            ],
        );

        $actor->notify($notification);
        $patient->notify($notification);

        return response()->json([
            'message' => 'Admission enregistree avec succes.',
            'data' => $admission,
        ], 201);
    }

    public function discharge(Request $request, int $id): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED], 403);
        }

        $admission = Admission::with('bed')->findOrFail($id);

        if ($actor->role === 'medecin') {
            $linked = $actor->doctorPatients()->where('users.id', $admission->patient_id)->exists();
            if (! $linked) {
                return response()->json(['message' => self::ACCESS_DENIED], 403);
            }
        }

        DB::transaction(function () use ($admission): void {
            $admission->update([
                'discharged_at' => now(),
                'status' => 'discharged',
            ]);

            if ($admission->bed) {
                $admission->bed->markAsAvailable();

                AdmissionBedHistory::query()
                    ->where('admission_id', $admission->id)
                    ->where('bed_id', $admission->bed_id)
                    ->whereNull('discharged_from_bed_at')
                    ->latest('admitted_to_bed_at')
                    ->limit(1)
                    ->update(['discharged_from_bed_at' => now()]);
            }
        });

        return response()->json([
            'message' => 'Sortie patient enregistree avec succes.',
            'data' => $admission,
        ]);
    }

    public function updateStatus(UpdateAdmissionStatusRequest $request, int $id): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin', 'receptionniste'], true)) {
            return response()->json(['message' => self::ACCESS_DENIED], 403);
        }

        $admission = Admission::findOrFail($id);
        $status = $request->validated()['status'];

        // Reception can manage intake states but cannot discharge patients.
        if ($actor->role === 'receptionniste' && $status === 'discharged') {
            return response()->json(['message' => 'La sortie patient doit etre validee par un medecin ou un admin.'], 403);
        }

        $admission->status = $status;
        if ($status === 'discharged') {
            $admission->discharged_at = now();
        }

        if ($status !== 'discharged') {
            $admission->discharged_at = null;
        }

        DB::transaction(function () use ($admission, $status): void {
            $admission->save();

            if ($status === 'discharged' && $admission->bed) {
                $admission->bed->markAsAvailable();

                AdmissionBedHistory::query()
                    ->where('admission_id', $admission->id)
                    ->where('bed_id', $admission->bed_id)
                    ->whereNull('discharged_from_bed_at')
                    ->latest('admitted_to_bed_at')
                    ->limit(1)
                    ->update(['discharged_from_bed_at' => now()]);
            }
        });

        return response()->json([
            'message' => 'Statut admission mis a jour avec succes.',
            'data' => $admission->load('patient:id,name,email'),
        ]);
    }
}
