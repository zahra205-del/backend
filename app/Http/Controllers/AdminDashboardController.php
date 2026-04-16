<?php

namespace App\Http\Controllers;

use App\Models\Admission;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class AdminDashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        $patients = User::query()->where('role', 'patient')->count();
        $doctors = User::query()->where('role', 'medecin')->count();
        $admissions = Admission::query()->whereIn('status', ['admitted', 'observation'])->count();

        $securityAlerts = AuditLog::query()
            ->whereIn('action', ['login_failed', 'security_error'])
            ->where('created_at', '>=', now()->subDays(7))
            ->count();

        return response()->json([
            'data' => [
                'patients' => $patients,
                'doctors' => $doctors,
                'admissions' => $admissions,
                'security_alerts' => $securityAlerts,
            ],
        ]);
    }
}
