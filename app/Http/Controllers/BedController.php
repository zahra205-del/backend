<?php

namespace App\Http\Controllers;

use App\Models\Bed;
use App\Models\Room;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class BedController extends Controller
{
    /**
     * Display all beds, optionally filtered by room or service
     */
    public function index(Request $request): JsonResponse
    {
        $query = Bed::with(['room.service'])
            ->where('is_active', true);

        if ($request->has('room_id')) {
            $query->where('room_id', $request->room_id);
        }

        if ($request->has('service_id')) {
            $query->where('service_id', $request->service_id);
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $beds = $query->get()->map(function ($bed) {
            $currentAdmission = $bed->currentAdmission();
            return [
                'id' => $bed->id,
                'room_id' => $bed->room_id,
                'service_id' => $bed->service_id,
                'service_name' => $bed->room->service->name,
                'room_number' => $bed->room->room_number,
                'bed_letter' => $bed->bed_letter,
                'full_identifier' => $bed->full_identifier,
                'status' => $bed->status,
                'is_active' => $bed->is_active,
                'current_patient' => $currentAdmission ? [
                    'id' => $currentAdmission->patient->id,
                    'name' => $currentAdmission->patient->name,
                    'email' => $currentAdmission->patient->email,
                ] : null,
            ];
        });

        return response()->json([
            'data' => $beds,
            'total' => $beds->count(),
        ]);
    }

    /**
     * Store a newly created bed
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'room_id' => 'required|exists:rooms,id',
            'bed_letter' => 'required|string|min:1|max:1',
            'service_id' => 'required|exists:services,id',
        ]);

        // Get room to validate service_id matches
        $room = Room::findOrFail($validated['room_id']);
        if ($room->service_id !== $validated['service_id']) {
            return response()->json([
                'error' => 'Le service ne correspond pas à la chambre',
            ], 422);
        }

        // Check if bed already exists in this room
        $exists = Bed::where('room_id', $validated['room_id'])
            ->where('bed_letter', strtoupper($validated['bed_letter']))
            ->exists();

        if ($exists) {
            return response()->json([
                'error' => 'Un lit avec cette lettre existe déjà dans cette chambre',
            ], 422);
        }

        $bed = Bed::create([
            'room_id' => $validated['room_id'],
            'service_id' => $validated['service_id'],
            'bed_letter' => strtoupper($validated['bed_letter']),
            'status' => Bed::STATUS_AVAILABLE,
        ]);

        return response()->json([
            'message' => 'Lit créé avec succès',
            'data' => [
                'id' => $bed->id,
                'room_id' => $bed->room_id,
                'service_id' => $bed->service_id,
                'bed_letter' => $bed->bed_letter,
                'full_identifier' => $bed->full_identifier,
                'status' => $bed->status,
            ],
        ], 201);
    }

    /**
     * Display the specified bed with details
     */
    public function show($id): JsonResponse
    {
        $bed = Bed::with(['room.service', 'admissionHistory.admission.patient'])->findOrFail($id);

        return response()->json([
            'id' => $bed->id,
            'room_id' => $bed->room_id,
            'service_id' => $bed->service_id,
            'room_number' => $bed->room->room_number,
            'service_name' => $bed->room->service->name,
            'bed_letter' => $bed->bed_letter,
            'full_identifier' => $bed->full_identifier,
            'status' => $bed->status,
            'is_active' => $bed->is_active,
            'current_admission' => $bed->currentAdmission() ? [
                'id' => $bed->currentAdmission()->id,
                'patient' => [
                    'id' => $bed->currentAdmission()->patient->id,
                    'name' => $bed->currentAdmission()->patient->name,
                    'email' => $bed->currentAdmission()->patient->email,
                ],
                'admitted_at' => $bed->currentAdmission()->admitted_at,
            ] : null,
            'history' => $bed->admissionHistory->map(function ($history) {
                return [
                    'id' => $history->id,
                    'patient_name' => $history->admission->patient->name,
                    'admitted_at' => $history->admitted_to_bed_at,
                    'discharged_at' => $history->discharged_from_bed_at,
                    'duration_hours' => $history->duration_hours,
                ];
            }),
        ]);
    }

    /**
     * Update the specified bed (change status, activate/deactivate)
     */
    public function update(Request $request, $id): JsonResponse
    {
        $bed = Bed::findOrFail($id);

        $validated = $request->validate([
            'status' => 'sometimes|in:available,occupied,maintenance,reserved',
            'is_active' => 'sometimes|boolean',
        ]);

        if (isset($validated['status'])) {
            // Don't allow manual status changes if bed is occupied
            if ($bed->status === Bed::STATUS_OCCUPIED && $validated['status'] !== Bed::STATUS_OCCUPIED) {
                return response()->json([
                    'error' => 'Impossible de changer le statut d\'un lit occupé sans décharger le patient d\'abord',
                ], 409);
            }
        }

        $bed->update($validated);

        return response()->json([
            'message' => 'Lit mis à jour',
            'data' => [
                'id' => $bed->id,
                'bed_letter' => $bed->bed_letter,
                'status' => $bed->status,
                'is_active' => $bed->is_active,
            ],
        ]);
    }

    /**
     * Delete the specified bed
     */
    public function destroy($id): JsonResponse
    {
        $bed = Bed::findOrFail($id);

        if ($bed->status === Bed::STATUS_OCCUPIED) {
            return response()->json([
                'error' => 'Impossible de supprimer un lit occupé',
            ], 409);
        }

        $bed->delete();

        return response()->json([
            'message' => 'Lit supprimé',
        ]);
    }

    /**
     * Get available beds in a room
     */
    public function getAvailableByRoom($roomId): JsonResponse
    {
        Room::findOrFail($roomId);

        $beds = Bed::byRoom($roomId)
            ->available()
            ->get()
            ->map(function ($bed) {
                return [
                    'id' => $bed->id,
                    'bed_letter' => $bed->bed_letter,
                    'full_identifier' => $bed->full_identifier,
                    'room_number' => $bed->room->room_number,
                ];
            });

        return response()->json([
            'data' => $beds,
            'total' => $beds->count(),
        ]);
    }

    /**
     * Get available beds in a service
     */
    public function getAvailableByService($serviceId): JsonResponse
    {
        $beds = Bed::byService($serviceId)
            ->available()
            ->with('room')
            ->get()
            ->map(function ($bed) {
                return [
                    'id' => $bed->id,
                    'room_id' => $bed->room_id,
                    'bed_letter' => $bed->bed_letter,
                    'full_identifier' => $bed->full_identifier,
                    'room_number' => $bed->room->room_number,
                ];
            });

        return response()->json([
            'data' => $beds,
            'total' => $beds->count(),
        ]);
    }

    /**
     * Change bed status
     */
    public function changeStatus($id, Request $request): JsonResponse
    {
        $bed = Bed::findOrFail($id);

        $validated = $request->validate([
            'status' => 'required|in:available,maintenance,reserved',
        ]);

        if ($bed->status === Bed::STATUS_OCCUPIED) {
            return response()->json([
                'error' => 'Impossible de changer le statut d\'un lit occupé',
            ], 409);
        }

        $bed->update(['status' => $validated['status']]);

        return response()->json([
            'message' => 'Statut du lit mis à jour',
            'data' => [
                'id' => $bed->id,
                'bed_letter' => $bed->bed_letter,
                'status' => $bed->status,
            ],
        ]);
    }
}
