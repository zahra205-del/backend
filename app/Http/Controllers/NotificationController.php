<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Models\NotificationRecipient;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $type = trim((string) $request->query('type', ''));
        $perPage = max(1, min(100, (int) $request->query('per_page', 20)));
        $actor = $request->user();

        $notifications = Notification::query()
            ->when($actor?->role === 'admin', function ($query) use ($actor): void {
                $query->where(function ($nested) use ($actor): void {
                    $nested->whereNull('notifiable_id')
                        ->orWhere('notifiable_id', '!=', $actor->id);
                });
            })
            ->when($type !== '', function ($query) use ($type): void {
                $query->where('type', 'like', "%{$type}%");
            })
            ->with('recipients.user:id,name,email')
            ->latest()
            ->paginate($perPage);

        return response()->json($notifications);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'string', 'max:120'],
            'title' => ['required', 'string', 'max:180'],
            'message' => ['required', 'string', 'max:4000'],
            'target' => ['required', 'in:all,role,users'],
            'role' => ['nullable', 'string', 'max:100'],
            'user_ids' => ['nullable', 'array'],
            'user_ids.*' => ['integer', 'exists:users,id'],
        ]);

        $actor = $request->user();
        $target = $validated['target'];
        $validationMessage = null;

        $recipientQuery = User::query()
            ->where('is_active', true);

        if ($target === 'role') {
            $role = trim((string) ($validated['role'] ?? ''));
            if ($role === '') {
                $validationMessage = 'Le role cible est requis.';
            } else {
                $recipientQuery->where('role', $role);
            }
        }

        if ($target === 'users') {
            $userIds = $validated['user_ids'] ?? [];
            if (count($userIds) === 0) {
                $validationMessage = 'Selectionnez au moins un utilisateur cible.';
            } else {
                $recipientQuery->whereIn('id', $userIds);
            }
        }

        if ($validationMessage !== null) {
            return response()->json(['message' => $validationMessage], 422);
        }

        $recipientIds = $recipientQuery->pluck('id')->all();

        if (count($recipientIds) === 0) {
            return response()->json(['message' => 'Aucun destinataire actif trouve pour cette diffusion.'], 422);
        }

        $notification = DB::transaction(function () use ($validated, $actor, $recipientIds): Notification {
            $notification = Notification::create([
                'id' => (string) Str::uuid(),
                'type' => $validated['type'],
                'notifiable_type' => User::class,
                'notifiable_id' => $actor?->id,
                'data' => [
                    'title' => $validated['title'],
                    'message' => $validated['message'],
                    'target' => $validated['target'],
                    'role' => $validated['role'] ?? null,
                ],
            ]);

            $rows = array_map(static function (int $userId) use ($notification): array {
                return [
                    'notification_id' => $notification->id,
                    'user_id' => $userId,
                    'read_at' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }, $recipientIds);

            NotificationRecipient::query()->insert($rows);

            return $notification;
        });

        return response()->json([
            'message' => 'Notification diffusee avec succes.',
            'data' => [
                'id' => $notification->id,
                'type' => $notification->type,
                'title' => $notification->data['title'] ?? null,
                'message' => $notification->data['message'] ?? null,
                'recipients_count' => count($recipientIds),
            ],
        ], 201);
    }

    public function myIndex(Request $request): JsonResponse
    {
        $user = $request->user();
        $perPage = max(1, min(100, (int) $request->query('per_page', 20)));

        $recipients = NotificationRecipient::query()
            ->where('user_id', $user->id)
            ->with('notification')
            ->latest()
            ->paginate($perPage);

        $items = collect($recipients->items())
            ->map(function (NotificationRecipient $recipient): array {
                $notification = $recipient->notification;

                return [
                    'id' => $notification?->id,
                    'type' => $notification?->type,
                    'title' => $notification?->data['title'] ?? null,
                    'message' => $notification?->data['message'] ?? null,
                    'data' => $notification?->data,
                    'created_at' => $notification?->created_at,
                    'read_at' => $recipient->read_at,
                    'is_read' => $recipient->read_at !== null,
                ];
            })
            ->values();

        return response()->json([
            'data' => $items,
            'total' => $recipients->total(),
            'current_page' => $recipients->currentPage(),
            'last_page' => $recipients->lastPage(),
        ]);
    }

    public function markMineAsRead(Request $request, string $id): JsonResponse
    {
        $recipient = NotificationRecipient::query()
            ->where('notification_id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        if (! $recipient->read_at) {
            $recipient->read_at = now();
            $recipient->save();
        }

        $remainingUnread = NotificationRecipient::query()
            ->where('notification_id', $id)
            ->whereNull('read_at')
            ->exists();

        if (! $remainingUnread) {
            Notification::query()
                ->where('id', $id)
                ->whereNull('read_at')
                ->update(['read_at' => now()]);
        }

        return response()->json([
            'message' => 'Notification marquee comme lue.',
        ]);
    }

    public function markAllMineAsRead(Request $request): JsonResponse
    {
        NotificationRecipient::query()
            ->where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json([
            'message' => 'Toutes les notifications ont ete marquees comme lues.',
        ]);
    }

    public function markAsRead(Request $request, string $id): JsonResponse
    {
        $notification = Notification::findOrFail($id);
        $notification->read_at = now();
        $notification->save();

        NotificationRecipient::query()
            ->where('notification_id', $id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json([
            'message' => 'Notification marquee comme lue.',
            'data' => $notification,
        ]);
    }
}
