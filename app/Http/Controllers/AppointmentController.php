<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAppointmentRequest;
use App\Http\Requests\UpdateAppointmentRequest;
use App\Models\Appointment;
use App\Models\User;
use App\Notifications\DoctorModuleNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AppointmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $scope = trim((string) $request->query('scope', 'today'));
        $search = trim((string) $request->query('search', ''));
        $date = trim((string) $request->query('date', ''));
        $status = trim((string) $request->query('status', ''));
        $doctorId = (int) $request->query('doctor_id', 0);
        $service = trim((string) $request->query('service', ''));
        $patientId = (int) $request->query('patient_id', 0);
        $perPage = max(1, min(100, (int) $request->query('per_page', 20)));

        $query = Appointment::query()
            ->with([
                'patient:id,name,email',
                'doctor:id,name,email',
                'doctor.medecinProfile:id,user_id,specialite_id,nom',
                'doctor.medecinProfile.specialite:id,nom',
            ]);

        if ($actor->role === 'medecin') {
            $query->where('doctor_id', $actor->id);
        } elseif ($actor->role === 'receptionniste') {
            if ($scope === 'today') {
                $query->whereBetween('appointment_at', [now()->startOfDay(), now()->endOfDay()]);
            } elseif ($scope === 'upcoming') {
                $query->where('appointment_at', '>=', now()->startOfDay());
            }
        }

        $query->when($patientId > 0, fn ($q) => $q->where('patient_id', $patientId));
        $query->when($doctorId > 0, fn ($q) => $q->where('doctor_id', $doctorId));
        $query->when($status !== '', fn ($q) => $q->where('status', $status));
        $query->when($date !== '', fn ($q) => $q->whereDate('appointment_at', $date));
        $query->when($service !== '', function ($q) use ($service): void {
            $q->whereHas('doctor.medecinProfile.specialite', function ($nested) use ($service): void {
                $nested->where('nom', 'like', "%{$service}%");
            });
        });
        $query->when($search !== '', function ($q) use ($search): void {
            $q->where(function ($nested) use ($search): void {
                $nested->whereHas('patient', function ($patientQuery) use ($search): void {
                    $patientQuery->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                })->orWhereHas('doctor', function ($doctorQuery) use ($search): void {
                    $doctorQuery->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            });
        });

        $appointments = $query
            ->orderBy('appointment_at')
            ->paginate($perPage)
            ->through(function (Appointment $appointment): array {
                return [
                    'id' => $appointment->id,
                    'patient_id' => $appointment->patient_id,
                    'doctor_id' => $appointment->doctor_id,
                    'appointment_at' => $appointment->appointment_at,
                    'status' => $appointment->status,
                    'reason' => $appointment->reason,
                    'cancelled_at' => $appointment->cancelled_at,
                    'patient' => $appointment->patient ? [
                        'id' => $appointment->patient->id,
                        'name' => $appointment->patient->name,
                        'email' => $appointment->patient->email,
                    ] : null,
                    'doctor' => $appointment->doctor ? [
                        'id' => $appointment->doctor->id,
                        'name' => $appointment->doctor->name,
                        'email' => $appointment->doctor->email,
                        'specialite' => $appointment->doctor->medecinProfile?->specialite?->nom,
                    ] : null,
                ];
            });

        return response()->json($appointments);
    }

    public function store(StoreAppointmentRequest $request): JsonResponse
    {
        $actor = $request->user();
        $validated = $request->validated();

        if (! in_array($actor->role, ['admin', 'medecin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $patient = User::query()
            ->where('role', 'patient')
            ->findOrFail($validated['patient_id']);

        $doctor = $actor;

        if ($actor->role === 'medecin') {
            $alreadyLinked = $actor->doctorPatients()->where('users.id', $patient->id)->exists();
            $actor->doctorPatients()->syncWithoutDetaching([
                $patient->id => ['attached_at' => now()],
            ]);

            if (! $alreadyLinked) {
                $actor->notify(new DoctorModuleNotification(
                    event: 'new_patient',
                    title: 'Nouveau patient associe',
                    message: "Le patient {$patient->name} a ete associe a votre suivi.",
                    payload: ['patient_id' => $patient->id],
                ));
            }
        } else {
            $doctorId = (int) ($validated['doctor_id'] ?? 0);
            $doctor = User::query()->where('role', 'medecin')->findOrFail($doctorId);
            $doctor->doctorPatients()->syncWithoutDetaching([
                $patient->id => ['attached_at' => now()],
            ]);
        }

        $duplicateQuery = Appointment::query()
            ->where('patient_id', $patient->id)
            ->where('appointment_at', $validated['appointment_at'])
            ->where('status', '!=', 'cancelled');

        if ($duplicateQuery->exists()) {
            return response()->json([
                'message' => 'Un rendez-vous existe deja pour ce patient a ce moment.',
            ], 422);
        }

        $appointment = Appointment::create([
            'doctor_id' => $doctor->id,
            'patient_id' => $patient->id,
            'appointment_at' => $validated['appointment_at'],
            'reason' => $validated['reason'] ?? null,
            'status' => $validated['status'] ?? 'scheduled',
        ]);

        $notification = new DoctorModuleNotification(
            event: 'appointment_created',
            title: 'Rendez-vous cree',
            message: "Un rendez-vous a ete planifie pour {$patient->name}.",
            payload: [
                'appointment_id' => $appointment->id,
                'patient_id' => $patient->id,
            ],
        );

        $actor->notify($notification);
        $patient->notify($notification);

        return response()->json([
            'message' => 'Rendez-vous cree avec succes.',
            'data' => $appointment->load('patient:id,name,email', 'doctor:id,name,email'),
        ], 201);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $validated = $request->validate([
            'status' => ['required', 'in:scheduled,confirmed,arrived,validated,completed,cancelled'],
        ]);

        $query = Appointment::query();

        if ($actor->role === 'medecin') {
            $query->where('doctor_id', $actor->id);
        }

        $appointment = $query->findOrFail($id);
        $newStatus = $validated['status'];

        if ($actor->role === 'receptionniste' && $newStatus === 'completed') {
            return response()->json(['message' => 'La reception ne peut pas terminer un rendez-vous.'], 403);
        }

        $appointment->status = $newStatus;

        if ($newStatus === 'cancelled') {
            $appointment->cancelled_at = now();
        } elseif ($appointment->cancelled_at && $newStatus !== 'cancelled') {
            $appointment->cancelled_at = null;
        }

        $appointment->save();

        return response()->json([
            'message' => 'Statut rendez-vous mis a jour avec succes.',
            'data' => $appointment->load([
                'patient:id,name,email',
                'doctor:id,name,email',
                'doctor.medecinProfile.specialite:id,nom',
            ]),
        ]);
    }

    public function update(UpdateAppointmentRequest $request, int $id): JsonResponse
    {
        $actor = $request->user();
        $validated = $request->validated();

        if (! in_array($actor->role, ['admin', 'medecin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $query = Appointment::query();

        if ($actor->role === 'medecin') {
            $query->where('doctor_id', $actor->id);
        }

        $appointment = $query->findOrFail($id);

        $appointment->fill($validated);

        if (($validated['status'] ?? null) === 'cancelled' && ! $appointment->cancelled_at) {
            $appointment->cancelled_at = now();
        }

        if (($validated['status'] ?? null) !== 'cancelled') {
            $appointment->cancelled_at = null;
        }

        $appointment->save();

        $notification = new DoctorModuleNotification(
            event: 'appointment_updated',
            title: 'Rendez-vous modifie',
            message: "Le rendez-vous #{$appointment->id} a ete modifie.",
            payload: [
                'appointment_id' => $appointment->id,
                'patient_id' => $appointment->patient_id,
                'status' => $appointment->status,
            ],
        );

        $actor->notify($notification);
        $appointment->patient?->notify($notification);

        return response()->json([
            'message' => 'Rendez-vous mis a jour avec succes.',
            'data' => $appointment->load('patient:id,name,email', 'doctor:id,name,email'),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $actor = $request->user();

        if (! in_array($actor->role, ['admin', 'medecin', 'receptionniste'], true)) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        $query = Appointment::query();

        if ($actor->role === 'medecin') {
            $query->where('doctor_id', $actor->id);
        }

        $appointment = $query->findOrFail($id);

        $appointment->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
        ]);

        $notification = new DoctorModuleNotification(
            event: 'appointment_cancelled',
            title: 'Rendez-vous annule',
            message: "Le rendez-vous #{$appointment->id} a ete annule.",
            payload: [
                'appointment_id' => $appointment->id,
                'patient_id' => $appointment->patient_id,
            ],
        );

        $actor->notify($notification);
        $appointment->patient?->notify($notification);

        return response()->json([
            'message' => 'Rendez-vous annule avec succes.',
            'data' => $appointment,
        ]);
    }
}
