<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\AuthQrSession;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Notification;
use App\Models\NotificationRecipient;
use App\Models\Ordonnance;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class CommunicationSecuritySeeder extends Seeder
{
    public function run(): void
    {
        $users = User::query()
            ->whereIn('email', [
                'admin@test.com',
                'receptionniste@test.com',
                'infirmier@test.com',
                'infirmiere@test.com',
                'pharmacien@test.com',
                'patient@test.com',
                'patient.sara@test.com',
            ])
            ->get()
            ->keyBy('email');

        $admin = $users->get('admin@test.com');
        $receptionist = $users->get('receptionniste@test.com');
        $nurse = $users->get('infirmier@test.com') ?? $users->get('infirmiere@test.com');
        $pharmacien = $users->get('pharmacien@test.com');
        $patient = $users->get('patient@test.com');
        $patientTwo = $users->get('patient.sara@test.com');

        if (! $receptionist || ! $nurse || ! $pharmacien || ! $patient) {
            return;
        }

        $appointmentId = (int) \App\Models\Appointment::query()->where('patient_id', $patient->id)->value('id');
        $ordonnanceId = (int) Ordonnance::query()->where('patient_id', $patient->id)->value('id');

        $conversationSpecs = [
            [
                'left' => $patient,
                'right' => $receptionist,
                'created_by' => $receptionist->id,
                'messages' => [
                    [
                        'sender_id' => $receptionist->id,
                        'receiver_id' => $patient->id,
                        'content' => 'Votre rendez-vous de suivi est confirme pour demain matin.',
                        'status' => 'read',
                        'context_type' => 'appointment_details',
                        'context_payload' => $appointmentId > 0 ? ['appointment_id' => $appointmentId] : null,
                        'created_at' => Carbon::now()->subDays(1)->subHours(2),
                    ],
                    [
                        'sender_id' => $patient->id,
                        'receiver_id' => $receptionist->id,
                        'content' => 'Merci, je serai present.',
                        'status' => 'read',
                        'context_type' => null,
                        'context_payload' => null,
                        'created_at' => Carbon::now()->subDays(1)->subHour(),
                    ],
                ],
            ],
            [
                'left' => $patient,
                'right' => $nurse,
                'created_by' => $nurse->id,
                'messages' => [
                    [
                        'sender_id' => $nurse->id,
                        'receiver_id' => $patient->id,
                        'content' => 'Note de soin: pensez a suivre votre inhalation apres effort.',
                        'status' => 'delivered',
                        'context_type' => 'care_note',
                        'context_payload' => ['note' => 'Hydratation + inhalation post effort'],
                        'created_at' => Carbon::now()->subHours(20),
                    ],
                    [
                        'sender_id' => $patient->id,
                        'receiver_id' => $nurse->id,
                        'content' => 'Merci, je confirme que la consigne est suivie.',
                        'status' => 'read',
                        'context_type' => null,
                        'context_payload' => null,
                        'created_at' => Carbon::now()->subHours(19),
                    ],
                ],
            ],
            [
                'left' => $patient,
                'right' => $pharmacien,
                'created_by' => $pharmacien->id,
                'messages' => [
                    [
                        'sender_id' => $pharmacien->id,
                        'receiver_id' => $patient->id,
                        'content' => 'Votre ordonnance est preparee en pharmacie.',
                        'status' => 'sent',
                        'context_type' => 'ordonnance',
                        'context_payload' => $ordonnanceId > 0 ? ['ordonnance_id' => $ordonnanceId] : null,
                        'created_at' => Carbon::now()->subHours(8),
                    ],
                    [
                        'sender_id' => $patient->id,
                        'receiver_id' => $pharmacien->id,
                        'content' => 'Je passerai cet apres-midi pour le retrait.',
                        'status' => 'read',
                        'context_type' => null,
                        'context_payload' => null,
                        'created_at' => Carbon::now()->subHours(7),
                    ],
                ],
            ],
        ];

        foreach ($conversationSpecs as $spec) {
            [$one, $two] = $this->normalizePair((int) $spec['left']->id, (int) $spec['right']->id);

            $conversation = Conversation::updateOrCreate(
                [
                    'participant_one_id' => $one,
                    'participant_two_id' => $two,
                ],
                [
                    'created_by_id' => $spec['created_by'],
                ]
            );

            foreach ($spec['messages'] as $messagePayload) {
                $message = Message::firstOrCreate(
                    [
                        'conversation_id' => $conversation->id,
                        'sender_id' => $messagePayload['sender_id'],
                        'receiver_id' => $messagePayload['receiver_id'],
                        'content' => $messagePayload['content'],
                    ],
                    [
                        'status' => $messagePayload['status'],
                        'context_type' => $messagePayload['context_type'],
                        'context_payload' => $messagePayload['context_payload'],
                        'created_at' => $messagePayload['created_at'],
                        'updated_at' => $messagePayload['created_at'],
                    ]
                );

                if ($message->wasRecentlyCreated) {
                    $message->delivered_at = in_array($messagePayload['status'], ['delivered', 'read'], true)
                        ? $messagePayload['created_at']->copy()->addMinutes(2)
                        : null;
                    $message->read_at = $messagePayload['status'] === 'read'
                        ? $messagePayload['created_at']->copy()->addMinutes(4)
                        : null;
                    $message->save();
                }
            }

            $lastMessageAt = Message::query()
                ->where('conversation_id', $conversation->id)
                ->max('created_at');

            $conversation->last_message_at = $lastMessageAt;
            $conversation->save();
        }

        if ($admin && $patientTwo) {
            $notification = Notification::updateOrCreate(
                ['id' => $this->deterministicUuid('seed:broadcast:maintenance')],
                [
                    'type' => 'system.broadcast',
                    'notifiable_type' => User::class,
                    'notifiable_id' => $admin->id,
                    'data' => [
                        'title' => 'Maintenance planifiee',
                        'message' => 'Maintenance applicative planifiee dimanche a 23:00.',
                        'target' => 'all',
                    ],
                    'read_at' => null,
                ]
            );

            foreach ([$patient->id, $patientTwo->id, $receptionist->id, $nurse->id, $pharmacien->id] as $recipientId) {
                NotificationRecipient::updateOrCreate(
                    [
                        'notification_id' => $notification->id,
                        'user_id' => $recipientId,
                    ],
                    [
                        'read_at' => $recipientId === $receptionist->id ? Carbon::now()->subHours(1) : null,
                    ]
                );
            }

            $targeted = Notification::updateOrCreate(
                ['id' => $this->deterministicUuid('seed:patient:test:followup')],
                [
                    'type' => 'patient.followup',
                    'notifiable_type' => User::class,
                    'notifiable_id' => $admin->id,
                    'data' => [
                        'title' => 'Rappel controle medical',
                        'message' => 'Veuillez confirmer votre visite de suivi sous 48h.',
                        'target' => 'users',
                    ],
                    'read_at' => null,
                ]
            );

            NotificationRecipient::updateOrCreate(
                [
                    'notification_id' => $targeted->id,
                    'user_id' => $patient->id,
                ],
                [
                    'read_at' => null,
                ]
            );
        }

        AuthQrSession::updateOrCreate(
            ['session_code' => 'QRSEEDPEND1'],
            [
                'requester_user_id' => $patient->id,
                'approver_user_id' => null,
                'status' => AuthQrSession::STATUS_PENDING,
                'challenge' => 'seed_pending_challenge_0001',
                'payload' => ['source' => 'kiosk', 'purpose' => 'login'],
                'approved_at' => null,
                'expires_at' => Carbon::now()->addMinutes(10),
                'used_at' => null,
                'meta' => ['seed' => true],
            ]
        );

        if ($receptionist) {
            AuthQrSession::updateOrCreate(
                ['session_code' => 'QRSEEDAPR01'],
                [
                    'requester_user_id' => $patientTwo?->id ?? $patient->id,
                    'approver_user_id' => $receptionist->id,
                    'status' => AuthQrSession::STATUS_APPROVED,
                    'challenge' => 'seed_approved_challenge_0002',
                    'payload' => ['source' => 'mobile_app', 'purpose' => 'login'],
                    'approved_at' => Carbon::now()->subMinutes(4),
                    'expires_at' => Carbon::now()->addMinutes(4),
                    'used_at' => null,
                    'meta' => ['seed' => true],
                ]
            );
        }

        if ($admin) {
            AuthQrSession::updateOrCreate(
                ['session_code' => 'QRSEEDEXC01'],
                [
                    'requester_user_id' => $patient->id,
                    'approver_user_id' => $admin->id,
                    'status' => AuthQrSession::STATUS_EXCHANGED,
                    'challenge' => 'seed_exchanged_challenge_0003',
                    'payload' => ['source' => 'desktop', 'purpose' => 'login'],
                    'approved_at' => Carbon::now()->subMinutes(30),
                    'expires_at' => Carbon::now()->addMinutes(2),
                    'used_at' => Carbon::now()->subMinutes(25),
                    'meta' => ['seed' => true],
                ]
            );
        }

        if ($admin) {
            AuditLog::updateOrCreate(
                [
                    'action' => 'seed_roles_permissions_initialized',
                    'auditable_type' => User::class,
                    'auditable_id' => $admin->id,
                ],
                [
                    'user_id' => $admin->id,
                    'meta' => ['source' => 'DatabaseSeeder', 'module' => 'access_control'],
                ]
            );

            AuditLog::updateOrCreate(
                [
                    'action' => 'seed_messaging_initialized',
                    'auditable_type' => Conversation::class,
                    'auditable_id' => Conversation::query()->min('id') ?? 0,
                ],
                [
                    'user_id' => $admin->id,
                    'meta' => ['source' => 'DatabaseSeeder', 'module' => 'messaging'],
                ]
            );

            AuditLog::updateOrCreate(
                [
                    'action' => 'seed_qr_sessions_initialized',
                    'auditable_type' => AuthQrSession::class,
                    'auditable_id' => AuthQrSession::query()->min('id') ?? 0,
                ],
                [
                    'user_id' => $admin->id,
                    'meta' => ['source' => 'DatabaseSeeder', 'module' => 'biometric_qr'],
                ]
            );
        }
    }

    private function normalizePair(int $firstUserId, int $secondUserId): array
    {
        return $firstUserId < $secondUserId
            ? [$firstUserId, $secondUserId]
            : [$secondUserId, $firstUserId];
    }

    private function deterministicUuid(string $seed): string
    {
        $hash = md5($seed);

        return sprintf(
            '%s-%s-%s-%s-%s',
            substr($hash, 0, 8),
            substr($hash, 8, 4),
            substr($hash, 12, 4),
            substr($hash, 16, 4),
            substr($hash, 20, 12)
        );
    }
}
