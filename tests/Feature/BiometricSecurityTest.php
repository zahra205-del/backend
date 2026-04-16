<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\Biometric\AiFaceService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BiometricSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_face_login_blocks_fallback_provider_outside_explicit_dev_mode(): void
    {
        config()->set('biometric.features.face_auth', true);
        config()->set('biometric.face_ai.fallback', true);
        config()->set('biometric.face_ai.allow_dev_fallback', false);
        config()->set('app.debug', false);

        User::factory()->create([
            'name' => 'Face User',
            'email' => 'face.user@test.local',
            'role' => 'patient',
            'is_active' => true,
            'biometric_enabled' => true,
            'face_embedding' => json_encode([0.1, 0.2, 0.3, 0.4]),
        ]);

        $this->mock(AiFaceService::class, function ($mock): void {
            $mock->shouldReceive('verify')
                ->once()
                ->andReturn([
                    'matched' => true,
                    'user_id' => 1,
                    'score' => 0.99,
                    'threshold' => 0.6,
                    'provider' => 'fallback-hash',
                    'error' => null,
                ]);
        });

        $response = $this->postJson('/api/biometric/face-login', [
            'face_probe' => str_repeat('A', 80),
            'email_hint' => 'face.user@test.local',
        ]);

        $response->assertStatus(503);
        $response->assertJsonPath('provider', 'fallback-hash');
    }
}
