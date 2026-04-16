<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Ordonnance;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class MessagingController extends Controller
{
    private const MESSAGING_ROLES = [
        'patient',
        'receptionniste',
        'infirmiere',
        'infirmier',
        'pharmacien',
    ];

    public function conversations(Request $request): JsonResponse
    {
        $actor = $request->user();
        $this->ensureMessagingRole($actor);

        Message::query()
            ->where('receiver_id', $actor->id)
            ->where('status', 'sent')
            ->update([
                'status' => 'delivered',
                'delivered_at' => now(),
            ]);

        $items = Conversation::query()
            ->with([
                'participantOne:id,name,email,role',
                'participantTwo:id,name,email,role',
                'lastMessage',
                'lastMessage.sender:id,name,role',
            ])
            ->withCount([
                'messages as unread_count' => function ($query) use ($actor): void {
                    $query
                        ->where('receiver_id', $actor->id)
                        ->where('status', '!=', 'read');
                },
            ])
            ->where(function ($query) use ($actor): void {
                $query->where('participant_one_id', $actor->id)
                    ->orWhere('participant_two_id', $actor->id);
            })
            ->orderByRaw('COALESCE(last_message_at, created_at) DESC')
            ->get();

        $data = $items->map(fn (Conversation $conversation): array => $this->formatConversation($conversation, $actor->id))->values();

        $contacts = $this->availableContacts($actor)
            ->map(fn (User $contact): array => [
                'id' => $contact->id,
                'name' => $contact->name,
                'email' => $contact->email,
                'role' => $contact->role,
            ])
            ->values();

        return response()->json([
            'data' => $data,
            'meta' => [
                'unread_total' => (int) $items->sum('unread_count'),
            ],
            'contacts' => $contacts,
        ]);
    }

    public function showConversation(Request $request, int $id): JsonResponse
    {
        $actor = $request->user();
        $this->ensureMessagingRole($actor);

        $conversation = $this->resolveConversationForActor($id, $actor->id);

        $this->markMessagesAsRead($conversation->id, $actor->id);

        $conversation->load([
            'participantOne:id,name,email,role',
            'participantTwo:id,name,email,role',
            'lastMessage',
            'lastMessage.sender:id,name,role',
        ]);

        $conversation->loadCount([
            'messages as unread_count' => function ($query) use ($actor): void {
                $query
                    ->where('receiver_id', $actor->id)
                    ->where('status', '!=', 'read');
            },
        ]);

        return response()->json([
            'data' => $this->formatConversation($conversation, $actor->id),
        ]);
    }

    public function messages(Request $request, int $conversationId): JsonResponse
    {
        $actor = $request->user();
        $this->ensureMessagingRole($actor);

        $conversation = $this->resolveConversationForActor($conversationId, $actor->id);

        $this->markMessagesAsRead($conversation->id, $actor->id);

        $messages = Message::query()
            ->with([
                'sender:id,name,role',
                'receiver:id,name,role',
            ])
            ->where('conversation_id', $conversation->id)
            ->orderBy('created_at')
            ->get()
            ->map(fn (Message $message): array => $this->formatMessage($message))
            ->values();

        $conversation->load([
            'participantOne:id,name,email,role',
            'participantTwo:id,name,email,role',
        ]);

        return response()->json([
            'conversation' => $this->formatConversation($conversation, $actor->id),
            'data' => $messages,
        ]);
    }

    public function storeMessage(Request $request): JsonResponse
    {
        $actor = $request->user();
        $this->ensureMessagingRole($actor);

        $validated = $request->validate([
            'conversation_id' => ['nullable', 'integer', 'exists:conversations,id'],
            'receiver_id' => ['nullable', 'integer', 'exists:users,id'],
            'content' => ['required', 'string', 'max:5000'],
            'context_type' => ['nullable', Rule::in(['ordonnance', 'care_note', 'appointment_details'])],
            'context_payload' => ['nullable', 'array'],
        ]);

        if (empty($validated['conversation_id']) && empty($validated['receiver_id'])) {
            throw ValidationException::withMessages([
                'receiver_id' => ['Le destinataire est obligatoire pour initialiser une conversation.'],
            ]);
        }

        if (! empty($validated['conversation_id'])) {
            $conversation = $this->resolveConversationForActor((int) $validated['conversation_id'], $actor->id);
            $receiver = $conversation->otherParticipantFor($actor->id);

            if (! $receiver) {
                return response()->json(['message' => 'Conversation invalide.'], 422);
            }
        } else {
            $receiver = User::query()->findOrFail((int) $validated['receiver_id']);
            if ((int) $receiver->id === (int) $actor->id) {
                throw ValidationException::withMessages([
                    'receiver_id' => ['Vous ne pouvez pas envoyer un message a vous-meme.'],
                ]);
            }

            $this->assertAllowedRolePair($actor, $receiver);
            $conversation = $this->findOrCreateConversation($actor->id, $receiver->id);
        }

        $this->assertAllowedRolePair($actor, $receiver);
        $this->validateContextPayload($validated['context_type'] ?? null, $validated['context_payload'] ?? null, $actor);

        $message = Message::query()->create([
            'conversation_id' => $conversation->id,
            'sender_id' => $actor->id,
            'receiver_id' => $receiver->id,
            'content' => trim((string) $validated['content']),
            'status' => 'sent',
            'context_type' => $validated['context_type'] ?? null,
            'context_payload' => $validated['context_payload'] ?? null,
        ]);

        $conversation->update([
            'last_message_at' => Carbon::now(),
        ]);

        $message->load([
            'sender:id,name,role',
            'receiver:id,name,role',
        ]);

        return response()->json([
            'message' => 'Message envoye.',
            'data' => $this->formatMessage($message),
        ], 201);
    }

    private function ensureMessagingRole(User $actor): void
    {
        if (! in_array((string) $actor->role, self::MESSAGING_ROLES, true)) {
            abort(403, 'Acces refuse.');
        }
    }

    private function resolveConversationForActor(int $conversationId, int $actorId): Conversation
    {
        $conversation = Conversation::query()->findOrFail($conversationId);

        if (! $conversation->involvesUser($actorId)) {
            abort(403, 'Acces refuse.');
        }

        return $conversation;
    }

    private function markMessagesAsRead(int $conversationId, int $receiverId): void
    {
        Message::query()
            ->where('conversation_id', $conversationId)
            ->where('receiver_id', $receiverId)
            ->whereIn('status', ['sent', 'delivered'])
            ->update([
                'status' => 'read',
                'delivered_at' => now(),
                'read_at' => now(),
            ]);
    }

    private function availableContacts(User $actor)
    {
        $role = (string) $actor->role;

        if ($role === 'patient') {
            return User::query()
                ->where('is_active', true)
                ->whereIn('role', ['receptionniste', 'infirmiere', 'infirmier', 'pharmacien'])
                ->orderBy('name')
                ->get();
        }

        return User::query()
            ->where('is_active', true)
            ->where('role', 'patient')
            ->orderBy('name')
            ->get();
    }

    private function findOrCreateConversation(int $firstUserId, int $secondUserId): Conversation
    {
        [$participantOneId, $participantTwoId] = $this->normalizePair($firstUserId, $secondUserId);

        return Conversation::query()->firstOrCreate(
            [
                'participant_one_id' => $participantOneId,
                'participant_two_id' => $participantTwoId,
            ],
            [
                'created_by_id' => $firstUserId,
            ]
        );
    }

    private function normalizePair(int $firstUserId, int $secondUserId): array
    {
        return $firstUserId < $secondUserId
            ? [$firstUserId, $secondUserId]
            : [$secondUserId, $firstUserId];
    }

    private function assertAllowedRolePair(User $sender, User $receiver): void
    {
        $senderRole = (string) $sender->role;
        $receiverRole = (string) $receiver->role;

        $isPatientSupportPair = ($senderRole === 'patient' && in_array($receiverRole, ['receptionniste', 'infirmiere', 'infirmier', 'pharmacien'], true))
            || ($receiverRole === 'patient' && in_array($senderRole, ['receptionniste', 'infirmiere', 'infirmier', 'pharmacien'], true));

        if (! $isPatientSupportPair) {
            throw ValidationException::withMessages([
                'receiver_id' => ['Ce canal est reserve aux echanges patient/service support.'],
            ]);
        }
    }

    private function validateContextPayload(?string $contextType, $contextPayload, User $sender): void
    {
        if (! $contextType) {
            return;
        }

        $allowed = $this->allowedContextTypesForSenderRole((string) $sender->role);

        if (! in_array($contextType, $allowed, true)) {
            throw ValidationException::withMessages([
                'context_type' => ['Type de piece jointe non autorise pour cette conversation.'],
            ]);
        }

        $payload = is_array($contextPayload) ? $contextPayload : [];

        if ($contextType === 'ordonnance') {
            $ordonnanceId = (int) ($payload['ordonnance_id'] ?? 0);
            if ($ordonnanceId <= 0 || ! Ordonnance::query()->whereKey($ordonnanceId)->exists()) {
                throw ValidationException::withMessages([
                    'context_payload.ordonnance_id' => ['Ordonnance introuvable.'],
                ]);
            }
            return;
        }

        if ($contextType === 'appointment_details') {
            $appointmentId = (int) ($payload['appointment_id'] ?? 0);
            if ($appointmentId <= 0 || ! Appointment::query()->whereKey($appointmentId)->exists()) {
                throw ValidationException::withMessages([
                    'context_payload.appointment_id' => ['Rendez-vous introuvable.'],
                ]);
            }
            return;
        }

        if ($contextType === 'care_note') {
            $note = trim((string) ($payload['note'] ?? ''));
            if ($note === '') {
                throw ValidationException::withMessages([
                    'context_payload.note' => ['La note de soin est obligatoire.'],
                ]);
            }
        }
    }

    private function allowedContextTypesForSenderRole(string $senderRole): array
    {
        return match ($senderRole) {
            'pharmacien' => ['ordonnance'],
            'receptionniste' => ['appointment_details'],
            'infirmiere', 'infirmier' => ['care_note'],
            default => [],
        };
    }

    private function formatConversation(Conversation $conversation, int $actorId): array
    {
        $other = $conversation->otherParticipantFor($actorId);
        $actor = $other ? $conversation->otherParticipantFor($other->id) : null;
        $allowedContextTypes = $other
            ? $this->allowedContextTypesForSenderRole((string) $actor?->role)
            : [];

        return [
            'id' => $conversation->id,
            'other_user' => $other ? [
                'id' => $other->id,
                'name' => $other->name,
                'email' => $other->email,
                'role' => $other->role,
            ] : null,
            'last_message_at' => $conversation->last_message_at?->toISOString(),
            'created_at' => $conversation->created_at?->toISOString(),
            'unread_count' => (int) ($conversation->unread_count ?? 0),
            'allowed_context_types' => $allowedContextTypes,
            'last_message' => $conversation->relationLoaded('lastMessage') && $conversation->lastMessage
                ? [
                    'id' => $conversation->lastMessage->id,
                    'sender_id' => $conversation->lastMessage->sender_id,
                    'receiver_id' => $conversation->lastMessage->receiver_id,
                    'content' => $conversation->lastMessage->content,
                    'status' => $conversation->lastMessage->status,
                    'context_type' => $conversation->lastMessage->context_type,
                    'context_payload' => $conversation->lastMessage->context_payload,
                    'created_at' => $conversation->lastMessage->created_at?->toISOString(),
                    'sender' => $conversation->lastMessage->relationLoaded('sender') && $conversation->lastMessage->sender
                        ? [
                            'id' => $conversation->lastMessage->sender->id,
                            'name' => $conversation->lastMessage->sender->name,
                            'role' => $conversation->lastMessage->sender->role,
                        ]
                        : null,
                ]
                : null,
        ];
    }

    private function formatMessage(Message $message): array
    {
        return [
            'id' => $message->id,
            'conversation_id' => $message->conversation_id,
            'sender_id' => $message->sender_id,
            'receiver_id' => $message->receiver_id,
            'content' => $message->content,
            'status' => $message->status,
            'context_type' => $message->context_type,
            'context_payload' => $message->context_payload,
            'delivered_at' => $message->delivered_at?->toISOString(),
            'read_at' => $message->read_at?->toISOString(),
            'created_at' => $message->created_at?->toISOString(),
            'sender' => $message->relationLoaded('sender') && $message->sender
                ? [
                    'id' => $message->sender->id,
                    'name' => $message->sender->name,
                    'role' => $message->sender->role,
                ]
                : null,
            'receiver' => $message->relationLoaded('receiver') && $message->receiver
                ? [
                    'id' => $message->receiver->id,
                    'name' => $message->receiver->name,
                    'role' => $message->receiver->role,
                ]
                : null,
        ];
    }
}
