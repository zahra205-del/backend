<?php

namespace Tests\Feature;

use App\Models\Ordonnance;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MessagingApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_patient_and_pharmacien_can_exchange_private_messages(): void
    {
        $patient = User::factory()->create([
            'name' => 'Patient Message',
            'email' => 'patient.message@test.local',
            'role' => 'patient',
            'is_active' => true,
        ]);

        $pharmacien = User::factory()->create([
            'name' => 'Pharmacien Message',
            'email' => 'pharmacien.message@test.local',
            'role' => 'pharmacien',
            'is_active' => true,
        ]);

        $outsider = User::factory()->create([
            'name' => 'Patient Outsider',
            'email' => 'patient.outsider@test.local',
            'role' => 'patient',
            'is_active' => true,
        ]);

        Sanctum::actingAs($patient);

        $sendResponse = $this->postJson('/api/messages', [
            'receiver_id' => $pharmacien->id,
            'content' => 'Bonjour, je souhaite verifier mon traitement.',
        ]);

        $sendResponse->assertCreated();
        $conversationId = (int) $sendResponse->json('data.conversation_id');

        Sanctum::actingAs($pharmacien);

        $conversationListResponse = $this->getJson('/api/conversations');
        $conversationListResponse->assertOk();
        $conversationListResponse->assertJsonPath('meta.unread_total', 1);

        $messagesResponse = $this->getJson("/api/messages/{$conversationId}");
        $messagesResponse->assertOk();
        $messagesResponse->assertJsonPath('data.0.status', 'read');

        $ordonnance = Ordonnance::query()->create([
            'patient_id' => $patient->id,
            'medecin_id' => null,
            'date' => now()->toDateString(),
            'details' => 'Prescription test pour messagerie',
            'status' => 'pending',
        ]);

        $replyResponse = $this->postJson('/api/messages', [
            'conversation_id' => $conversationId,
            'content' => 'Ordonnance prete pour retrait.',
            'context_type' => 'ordonnance',
            'context_payload' => [
                'ordonnance_id' => $ordonnance->id,
            ],
        ]);

        $replyResponse->assertCreated();
        $replyResponse->assertJsonPath('data.context_type', 'ordonnance');

        Sanctum::actingAs($outsider);

        $forbiddenResponse = $this->getJson("/api/conversations/{$conversationId}");
        $forbiddenResponse->assertForbidden();
    }
}
