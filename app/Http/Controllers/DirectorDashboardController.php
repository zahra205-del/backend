<?php

namespace App\Http\Controllers;

use App\Models\Admission;
use App\Models\Appointment;
use App\Models\AuditLog;
use App\Models\Bed;
use App\Models\PatientOrientation;
use App\Models\PharmacyProduct;
use App\Models\Service;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class DirectorDashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        $patients = User::query()->where('role', 'patient')->count();
        $doctors = User::query()->where('role', 'medecin')->count();
        $receptionists = User::query()->where('role', 'receptionniste')->count();

        $activeAdmissions = Admission::query()->active()->count();
        $todayAppointments = Appointment::query()->whereDate('appointment_at', today())->count();
        $pendingOrientations = PatientOrientation::query()->where('status', 'pending')->count();
        $lowStockProducts = PharmacyProduct::query()
            ->where('is_active', true)
            ->whereColumn('current_stock', '<=', 'min_stock')
            ->count();

        $securityAlerts = AuditLog::query()
            ->whereIn('action', ['login_failed', 'security_error'])
            ->where('created_at', '>=', now()->subDays(7))
            ->count();

        $totalBeds = Bed::query()->count();
        $occupiedBeds = Bed::occupied()->count();
        $occupancyRate = $totalBeds > 0 ? round(($occupiedBeds / $totalBeds) * 100, 1) : 0;

        $serviceOverview = Service::query()
            ->active()
            ->withCount([
                'rooms',
                'beds',
                'beds as occupied_beds_count' => function ($query): void {
                    $query->where('status', Bed::STATUS_OCCUPIED);
                },
                'beds as available_beds_count' => function ($query): void {
                    $query->where('status', Bed::STATUS_AVAILABLE);
                },
            ])
            ->orderBy('name')
            ->get()
            ->map(function (Service $service): array {
                $occupancyRate = $service->beds_count > 0
                    ? round(($service->occupied_beds_count / $service->beds_count) * 100, 1)
                    : 0;

                return [
                    'id' => $service->id,
                    'name' => $service->name,
                    'rooms_count' => $service->rooms_count,
                    'beds_count' => $service->beds_count,
                    'occupied_beds_count' => $service->occupied_beds_count,
                    'available_beds_count' => $service->available_beds_count,
                    'occupancy_rate' => $occupancyRate,
                ];
            });

        $recentAdmissions = Admission::query()
            ->with([
                'patient:id,name,email',
                'service:id,name',
                'room:id,room_number',
                'bed:id,bed_letter,room_id',
            ])
            ->latest('admitted_at')
            ->limit(5)
            ->get()
            ->map(function (Admission $admission): array {
                return [
                    'id' => $admission->id,
                    'patient' => $admission->patient?->name,
                    'service' => $admission->service?->name,
                    'room' => $admission->room?->room_number,
                    'bed' => $admission->bed?->bed_letter,
                    'status' => $admission->status,
                    'admitted_at' => optional($admission->admitted_at)->format('Y-m-d H:i'),
                ];
            });

        $criticalStocks = PharmacyProduct::query()
            ->where('is_active', true)
            ->whereColumn('current_stock', '<=', 'min_stock')
            ->orderBy('current_stock')
            ->limit(5)
            ->get()
            ->map(function (PharmacyProduct $product): array {
                return [
                    'id' => $product->id,
                    'sku' => $product->sku,
                    'name' => $product->name,
                    'current_stock' => $product->current_stock,
                    'min_stock' => $product->min_stock,
                    'shortage' => max(0, $product->min_stock - $product->current_stock),
                ];
            });

        $recentOrientations = PatientOrientation::query()
            ->with(['patient:id,name,email', 'doctor:id,name,email'])
            ->latest('oriented_at')
            ->limit(5)
            ->get()
            ->map(function (PatientOrientation $orientation): array {
                return [
                    'id' => $orientation->id,
                    'patient' => $orientation->patient?->name,
                    'service' => $orientation->target_service,
                    'doctor' => $orientation->doctor?->name,
                    'priority' => $orientation->priority,
                    'status' => $orientation->status,
                    'oriented_at' => optional($orientation->oriented_at)->format('Y-m-d H:i'),
                ];
            });

        return response()->json([
            'data' => [
                'kpis' => [
                    'patients' => $patients,
                    'doctors' => $doctors,
                    'receptionists' => $receptionists,
                    'active_admissions' => $activeAdmissions,
                    'today_appointments' => $todayAppointments,
                    'pending_orientations' => $pendingOrientations,
                    'low_stock_products' => $lowStockProducts,
                    'security_alerts' => $securityAlerts,
                    'occupancy_rate' => $occupancyRate,
                    'total_beds' => $totalBeds,
                    'occupied_beds' => $occupiedBeds,
                ],
                'service_overview' => $serviceOverview,
                'recent_admissions' => $recentAdmissions,
                'critical_stocks' => $criticalStocks,
                'recent_orientations' => $recentOrientations,
            ],
        ]);
    }
}

