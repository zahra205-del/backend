<?php

namespace App\Http\Controllers;

use App\Models\Room;
use App\Models\Service;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class RoomController extends Controller
{
    /**
     * Display all rooms, optionally filtered by service
     */
    public function index(Request $request): JsonResponse
    {
        $query = Room::with(['service', 'beds'])
            ->active();

        if ($request->has('service_id')) {
            $query->where('service_id', $request->service_id);
        }

        $rooms = $query->get()->map(function ($room) {
            $availableBeds = $room->beds->where('status', 'available')->count();
            $occupiedBeds = $room->beds->where('status', 'occupied')->count();

            return [
                'id' => $room->id,
                'service_id' => $room->service_id,
                'service_name' => $room->service->name,
                'room_number' => $room->room_number,
                'floor' => $room->floor,
                'type' => $room->type,
                'max_beds' => $room->max_beds,
                'total_beds' => $room->beds->count(),
                'available_beds' => $availableBeds,
                'occupied_beds' => $occupiedBeds,
                'occupancy_rate' => $room->beds->count() > 0 
                    ? round(($occupiedBeds / $room->beds->count()) * 100, 2)
                    : 0,
            ];
        });

        return response()->json([
            'data' => $rooms,
            'total' => $rooms->count(),
        ]);
    }

    /**
     * Store a newly created room
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'service_id' => 'required|exists:services,id',
            'room_number' => 'required|string',
            'floor' => 'required|integer|min:1|max:20',
            'type' => 'required|in:single,double,triple',
            'max_beds' => 'required|integer|min:1|max:10',
        ]);

        // Check unique constraint
        $exists = Room::where('service_id', $validated['service_id'])
            ->where('room_number', $validated['room_number'])
            ->exists();

        if ($exists) {
            return response()->json([
                'error' => 'Une chambre avec ce numéro existe déjà dans ce service',
            ], 422);
        }

        $room = Room::create($validated);

        return response()->json([
            'message' => 'Chambre créée avec succès',
            'data' => $room,
        ], 201);
    }

    /**
     * Display the specified room with its beds
     */
    public function show($id): JsonResponse
    {
        $room = Room::with(['service', 'beds', 'admissions.patient'])->findOrFail($id);

        $beds = $room->beds->map(function ($bed) {
            $currentAdmission = $bed->currentAdmission();
            return [
                'id' => $bed->id,
                'bed_letter' => $bed->bed_letter,
                'status' => $bed->status,
                'is_active' => $bed->is_active,
                'current_patient' => $currentAdmission ? [
                    'id' => $currentAdmission->patient->id,
                    'name' => $currentAdmission->patient->name,
                    'email' => $currentAdmission->patient->email,
                    'admitted_at' => $currentAdmission->admitted_at,
                ] : null,
            ];
        });

        return response()->json([
            'id' => $room->id,
            'service_id' => $room->service_id,
            'service_name' => $room->service->name,
            'room_number' => $room->room_number,
            'floor' => $room->floor,
            'type' => $room->type,
            'max_beds' => $room->max_beds,
            'beds' => $beds,
            'stats' => [
                'total_beds' => $room->beds->count(),
                'available_beds' => $room->beds->where('status', 'available')->count(),
                'occupied_beds' => $room->beds->where('status', 'occupied')->count(),
            ],
        ]);
    }

    /**
     * Update the specified room
     */
    public function update(Request $request, $id): JsonResponse
    {
        $room = Room::findOrFail($id);

        $validated = $request->validate([
            'room_number' => 'sometimes|string',
            'floor' => 'sometimes|integer|min:1|max:20',
            'type' => 'sometimes|in:single,double,triple',
            'max_beds' => 'sometimes|integer|min:1|max:10',
            'is_active' => 'sometimes|boolean',
        ]);

        $room->update($validated);

        return response()->json([
            'message' => 'Chambre mise à jour',
            'data' => $room,
        ]);
    }

    /**
     * Delete the specified room
     */
    public function destroy($id): JsonResponse
    {
        $room = Room::findOrFail($id);

        // Check if room has occupied beds
        if ($room->beds()->where('status', 'occupied')->exists()) {
            return response()->json([
                'error' => 'Impossible de supprimer une chambre avec des lits occupés',
            ], 409);
        }

        $room->delete();

        return response()->json([
            'message' => 'Chambre supprimée',
        ]);
    }

    /**
     * Get all rooms in a service
     */
    public function getByService($serviceId): JsonResponse
    {
        Service::findOrFail($serviceId);

        $rooms = Room::where('service_id', $serviceId)
            ->active()
            ->with('beds')
            ->get()
            ->map(function ($room) {
                return [
                    'id' => $room->id,
                    'room_number' => $room->room_number,
                    'floor' => $room->floor,
                    'type' => $room->type,
                    'max_beds' => $room->max_beds,
                    'available_beds' => $room->beds->where('status', 'available')->count(),
                    'occupied_beds' => $room->beds->where('status', 'occupied')->count(),
                ];
            });

        return response()->json([
            'data' => $rooms,
            'total' => $rooms->count(),
        ]);
    }
}
