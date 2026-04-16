<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Non authentifie.'], 401);
        }

        $normalized = array_map(function (string $role): string {
            return match ($role) {
                'doctor' => 'medecin',
                default => $role,
            };
        }, $roles);

        $hasRoleColumn = in_array($user->role, $normalized, true);
        $hasRoleRelation = $user->roles()->whereIn('name', $normalized)->exists();

        if (! $hasRoleColumn && ! $hasRoleRelation) {
            return response()->json(['message' => 'Acces refuse.'], 403);
        }

        return $next($request);
    }
}
