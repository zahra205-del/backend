<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = max(1, min(200, (int) $request->query('per_page', 20)));
        $action = trim((string) $request->query('action', ''));

        $logs = AuditLog::query()
            ->with('user:id,name,email')
            ->when($action !== '', function ($query) use ($action): void {
                $query->where('action', 'like', "%{$action}%");
            })
            ->latest()
            ->paginate($perPage);

        return response()->json($logs);
    }
}
