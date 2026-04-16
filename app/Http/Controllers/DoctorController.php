<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DoctorController extends Controller
{
    public function patients(Request $request): JsonResponse
    {
        $doctor = $request->user();

        $patients = $doctor->doctorPatients()
            ->with(['medicalRecord', 'patientProfile'])
            ->orderBy('name')
            ->get()
            ->map(function ($patient): array {
                return [
                    'id' => $patient->id,
                    'name' => $patient->name,
                    'email' => $patient->email,
                    'phone' => $patient->patientProfile?->phone,
                    'first_name' => $patient->patientProfile?->first_name,
                    'last_name' => $patient->patientProfile?->last_name,
                    'record' => [
                        'general_info' => $patient->medicalRecord?->general_info,
                        'antecedents' => $patient->medicalRecord?->medical_history ?? $patient->medicalRecord?->antecedents ?? [],
                        'allergies' => $patient->medicalRecord?->allergies ?? [],
                        'treatments' => $patient->medicalRecord?->current_treatments ?? $patient->medicalRecord?->treatments ?? [],
                    ],
                    'created_at' => $patient->created_at,
                ];
            });

        return response()->json([
            'data' => $patients,
        ]);
    }

    public function patientDetails(Request $request, int $id): JsonResponse
    {
        $doctor = $request->user();

        $patient = $doctor->doctorPatients()
            ->where('users.id', $id)
            ->with([
                'patientProfile',
                'medicalRecord',
                'consultationsAsPatient' => function ($query) use ($doctor): void {
                    $query->where('doctor_id', $doctor->id)
                        ->latest('consultation_date');
                },
                'appointmentsAsPatient' => function ($query) use ($doctor): void {
                    $query->where('doctor_id', $doctor->id)
                        ->latest('appointment_at');
                },
                'admissions' => fn ($query) => $query->latest('admitted_at'),
            ])
            ->firstOrFail();

        return response()->json([
            'data' => [
                'id' => $patient->id,
                'name' => $patient->name,
                'email' => $patient->email,
                'profile' => $patient->patientProfile,
                'medical_record' => [
                    'general_info' => $patient->medicalRecord?->general_info,
                    'antecedents' => $patient->medicalRecord?->medical_history ?? $patient->medicalRecord?->antecedents ?? [],
                    'allergies' => $patient->medicalRecord?->allergies ?? [],
                    'treatments' => $patient->medicalRecord?->current_treatments ?? $patient->medicalRecord?->treatments ?? [],
                ],
                'consultations' => $patient->consultationsAsPatient->map(function ($consultation): array {
                    return [
                        'id' => $consultation->id,
                        'consultation_date' => $consultation->consultation_date,
                        'notes' => $consultation->notes,
                        'diagnosis' => $consultation->diagnosis,
                        'treatment' => $consultation->treatment,
                        'ai_suggestions' => $consultation->ai_suggestions,
                    ];
                }),
                'appointments' => $patient->appointmentsAsPatient->map(function ($appointment): array {
                    return [
                        'id' => $appointment->id,
                        'appointment_at' => $appointment->appointment_at,
                        'status' => $appointment->status,
                        'reason' => $appointment->reason,
                        'cancelled_at' => $appointment->cancelled_at,
                    ];
                }),
                'admissions' => $patient->admissions,
            ],
        ]);
    }

    public function notifications(Request $request): JsonResponse
    {
        $doctor = $request->user();

        return response()->json([
            'data' => $doctor->notifications()->latest()->limit(30)->get(),
        ]);
    }

    public function markNotificationRead(Request $request, string $id): JsonResponse
    {
        $doctor = $request->user();
        $notification = $doctor->notifications()->where('id', $id)->firstOrFail();

        if ($notification->read_at === null) {
            $notification->markAsRead();
        }

        return response()->json([
            'message' => 'Notification marquee comme lue.',
        ]);
    }

    public function markAllNotificationsRead(Request $request): JsonResponse
    {
        $doctor = $request->user();
        $doctor->unreadNotifications->markAsRead();

        return response()->json([
            'message' => 'Toutes les notifications ont ete marquees comme lues.',
        ]);
    }
}
