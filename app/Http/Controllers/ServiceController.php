<?php

namespace App\Http\Controllers;

use App\Models\Service;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ServiceController extends Controller
{
    /**
     * Display a listing of all services
     */
    public function index(): JsonResponse
    {
        $services = Service::active()
            ->with(['rooms' => function ($q) { $q->active(); }])
            ->get()
            ->map(function ($service) {
                return [
                    'id' => $service->id,
                    'name' => $service->name,
                    'description' => $service->description,
                    'max_beds' => $service->max_beds,
                    'rooms_count' => $service->rooms->count(),
                    'available_beds_count' => $service->beds()->where('status', 'available')->count(),
                    'occupied_beds_count' => $service->beds()->where('status', 'occupied')->count(),
                    'is_active' => $service->is_active,
                ];
            });

        return response()->json([
            'data' => $services,
            'total' => $services->count(),
        ]);
    }

    /**
     * Store a newly created service
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|unique:services',
            'description' => 'nullable|string',
            'max_beds' => 'required|integer|min:1|max:200',
        ]);

        $service = Service::create($validated);

        return response()->json([
            'message' => 'Service créé avec succès',
            'data' => $service,
        ], 201);
    }

    /**
     * Display the specified service with its rooms and beds
     */
    public function show($id): JsonResponse
    {
        $service = Service::with(['rooms.beds', 'beds'])->findOrFail($id);

        return response()->json([
            'id' => $service->id,
            'name' => $service->name,
            'description' => $service->description,
            'max_beds' => $service->max_beds,
            'is_active' => $service->is_active,
            'rooms' => $service->rooms->map(function ($room) {
                return [
                    'id' => $room->id,
                    'room_number' => $room->room_number,
                    'floor' => $room->floor,
                    'type' => $room->type,
                    'max_beds' => $room->max_beds,
                    'beds_count' => $room->beds->count(),
                    'available_beds' => $room->beds->where('status', 'available')->count(),
                    'occupied_beds' => $room->beds->where('status', 'occupied')->count(),
                ];
            }),
            'stats' => [
                'total_beds' => $service->beds()->count(),
                'available_beds' => $service->beds()->where('status', 'available')->count(),
                'occupied_beds' => $service->beds()->where('status', 'occupied')->count(),
                'maintenance_beds' => $service->beds()->where('status', 'maintenance')->count(),
                'occupancy_rate' => $service->beds()->count() > 0 
                    ? round(($service->beds()->where('status', 'occupied')->count() / $service->beds()->count()) * 100, 2)
                    : 0,
            ],
        ]);
    }

    /**
     * Update the specified service
     */
    public function update(Request $request, $id): JsonResponse
    {
        $service = Service::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|unique:services,name,' . $id,
            'description' => 'nullable|string',
            'max_beds' => 'sometimes|integer|min:1|max:200',
            'is_active' => 'sometimes|boolean',
        ]);

        $service->update($validated);

        return response()->json([
            'message' => 'Service mis à jour',
            'data' => $service,
        ]);
    }

    /**
     * Delete the specified service
     */
    public function destroy($id): JsonResponse
    {
        $service = Service::findOrFail($id);

        // Check if service has any active admissions
        if ($service->admissions()->where('status', 'admitted')->exists()) {
            return response()->json([
                'error' => 'Impossible de supprimer un service avec des patients admis',
            ], 409);
        }

        $service->delete();

        return response()->json([
            'message' => 'Service supprimé',
        ]);
    }

    /**
     * Get occupancy summary for service
     */
    public function occupancy($id): JsonResponse
    {
        $service = Service::findOrFail($id);

        $totalBeds = $service->beds()->count();
        $occupiedBeds = $service->beds()->where('status', 'occupied')->count();

        return response()->json([
            'service_id' => $service->id,
            'service_name' => $service->name,
            'total_beds' => $totalBeds,
            'occupied_beds' => $occupiedBeds,
            'available_beds' => $totalBeds - $occupiedBeds,
            'occupancy_rate' => $totalBeds > 0 ? round(($occupiedBeds / $totalBeds) * 100, 2) : 0,
        ]);
    }
}
