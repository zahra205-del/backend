<?php

namespace App\Http\Controllers;

use App\Models\AuthQrSession;
use App\Models\User;
use App\Services\Biometric\AiFaceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class BiometricAuthController extends Controller
{
    public function __construct(private readonly AiFaceService $aiFaceService)
    {
    }

    public function enrollFace(Request $request): JsonResponse
    {
        if (! (bool) config('biometric.features.face_auth', true)) {
            return response()->json(['message' => 'Face authentication is disabled.'], 503);
        }

        $validated = $request->validate([
            'face_probe' => ['required', 'string', 'min:40'],
        ]);

        $user = $request->user();
        $result = $this->persistFaceEnrollment($user, $validated['face_probe']);

        if (! $result['ok']) {
            return response()->json([
                'message' => $result['message'],
                'error' => $result['error'],
            ], $result['status']);
        }

        return response()->json([
            'message' => 'Face enrollment completed.',
            'user' => $user->fresh(),
            'face_image_url' => $result['face_image_url'],
            'provider' => $result['provider'],
        ]);
    }

    public function refreshFace(Request $request): JsonResponse
    {
        if (! (bool) config('biometric.features.face_auth', true)) {
            return response()->json(['message' => 'Face authentication is disabled.'], 503);
        }

        $validated = $request->validate([
            'face_probe' => ['required', 'string', 'min:40'],
        ]);

        $user = $request->user();

        if (! $user->biometric_enabled || empty($user->face_embedding)) {
            return response()->json([
                'message' => 'Face refresh requires an existing enrollment.',
            ], 422);
        }

        $result = $this->persistFaceEnrollment($user, $validated['face_probe']);

        if (! $result['ok']) {
            return response()->json([
                'message' => $result['message'],
                'error' => $result['error'],
            ], $result['status']);
        }

        return response()->json([
            'message' => 'Face enrollment refreshed.',
            'user' => $user->fresh(),
            'face_image_url' => $result['face_image_url'],
            'provider' => $result['provider'],
        ]);
    }

    public function faceLogin(Request $request): JsonResponse
    {
        if (! (bool) config('biometric.features.face_auth', true)) {
            return response()->json(['message' => 'Face authentication is disabled.'], 503);
        }

        $validated = $request->validate([
            'face_probe' => ['required', 'string', 'min:40'],
            'email_hint' => ['nullable', 'email'],
        ]);

        $baseQuery = User::query()
            ->where('biometric_enabled', true)
            ->whereNotNull('face_embedding');

        $emailHint = trim((string) ($validated['email_hint'] ?? ''));
        $query = clone $baseQuery;

        if ($emailHint !== '') {
            $query->where('email', $emailHint);
        }

        $candidates = $query
            ->select(['id', 'face_embedding'])
            ->limit(200)
            ->get()
            ->map(function (User $candidate): ?array {
                $embedding = json_decode((string) $candidate->face_embedding, true);

                if (! is_array($embedding) || $embedding === []) {
                    return null;
                }

                return [
                    'user_id' => $candidate->id,
                    'embedding' => $embedding,
                ];
            })
            ->filter()
            ->values()
            ->all();

        if ($candidates === []) {
            if ($emailHint !== '') {
                $hintUser = User::query()->where('email', $emailHint)->first(['id', 'biometric_enabled', 'face_embedding']);

                if (! $hintUser) {
                    return response()->json([
                        'message' => 'Aucun compte trouve pour cet email.',
                    ], 404);
                }

                if (! $hintUser->biometric_enabled || empty($hintUser->face_embedding)) {
                    return response()->json([
                        'message' => 'Ce compte n est pas encore enrôle pour Face ID. Connectez-vous avec mot de passe puis activez Face ID.',
                    ], 422);
                }
            }

            return response()->json([
                'message' => 'Aucun candidat biométrique disponible.',
            ], 401);
        }

        $verifyResult = $this->aiFaceService->verify($validated['face_probe'], $candidates);
        $provider = (string) ($verifyResult['provider'] ?? '');

        if ($this->isFallbackProvider($provider) && ! $this->isDevFaceFallbackAllowed()) {
            return response()->json([
                'message' => 'Real Face ID provider is unavailable. Login is blocked without a real model.',
                'provider' => $provider,
            ], 503);
        }

        if (! ($verifyResult['matched'] ?? false) || empty($verifyResult['user_id'])) {
            return response()->json([
                'message' => 'Face verification failed.',
                'score' => $verifyResult['score'] ?? null,
                'threshold' => $verifyResult['threshold'] ?? null,
            ], 401);
        }

        $user = User::query()
            ->where('id', $verifyResult['user_id'])
            ->where('biometric_enabled', true)
            ->first();

        if (! $user) {
            return response()->json([
                'message' => 'Matched user is invalid.',
            ], 401);
        }

        $token = $user->createToken('face_login')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
            'provider' => $provider !== '' ? $provider : null,
            'score' => $verifyResult['score'] ?? null,
            'threshold' => $verifyResult['threshold'] ?? null,
        ]);
    }

    public function createQrSession(Request $request): JsonResponse
    {
        if (! (bool) config('biometric.features.qr_auth', true)) {
            return response()->json(['message' => 'QR authentication is disabled.'], 503);
        }

        $validated = $request->validate([
            'requester_user_id' => ['nullable', 'integer', 'exists:users,id', 'required_without:requester_email'],
            'requester_email' => ['nullable', 'email', 'required_without:requester_user_id'],
            'payload' => ['nullable', 'array'],
        ]);

        $requester = isset($validated['requester_user_id'])
            ? User::query()->find($validated['requester_user_id'])
            : User::query()->where('email', $validated['requester_email'] ?? '')->first();

        if (! $requester) {
            return response()->json(['message' => 'Requester user was not found.'], 404);
        }

        $session = AuthQrSession::create([
            'requester_user_id' => $requester->id,
            'session_code' => $this->generateSessionCode(),
            'status' => AuthQrSession::STATUS_PENDING,
            'challenge' => Str::random(64),
            'payload' => $validated['payload'] ?? null,
            'expires_at' => now()->addSeconds(max(10, (int) config('biometric.qr.session_ttl', 300))),
            'meta' => [
                'ip_address' => $request->ip(),
                'user_agent' => (string) $request->userAgent(),
            ],
        ]);

        return response()->json([
            'status' => 'success',
            'session' => [
                'session_code' => $session->session_code,
                'challenge' => $session->challenge,
                'requester_user_id' => $session->requester_user_id,
                'expires_at' => $session->expires_at,
                'status' => $session->status,
            ],
            'session_code' => $session->session_code,
            'challenge' => $session->challenge,
            'expires_at' => $session->expires_at,
        ], 201);
    }

    public function qrSessionStatus(string $sessionCode): JsonResponse
    {
        if (! (bool) config('biometric.features.qr_auth', true)) {
            return response()->json(['message' => 'QR authentication is disabled.'], 503);
        }

        $session = AuthQrSession::query()
            ->where('session_code', strtoupper($sessionCode))
            ->first();

        if (! $session) {
            return response()->json(['message' => 'QR session not found.'], 404);
        }

        return response()->json([
            'status' => 'success',
            'session' => [
                'session_code' => $session->session_code,
                'status' => $session->status,
                'requester_user_id' => $session->requester_user_id,
                'approver_user_id' => $session->approver_user_id,
                'approved_at' => $session->approved_at,
                'expires_at' => $session->expires_at,
                'used_at' => $session->used_at,
                'is_expired' => $session->isExpired(),
            ],
            'session_code' => $session->session_code,
            'requester_user_id' => $session->requester_user_id,
            'approver_user_id' => $session->approver_user_id,
            'approved_at' => $session->approved_at,
            'expires_at' => $session->expires_at,
            'used_at' => $session->used_at,
            'is_expired' => $session->isExpired(),
        ]);
    }

    public function approveQrSession(Request $request, string $sessionCode): JsonResponse
    {
        if (! (bool) config('biometric.features.qr_auth', true)) {
            return response()->json(['message' => 'QR authentication is disabled.'], 503);
        }

        $session = AuthQrSession::query()
            ->where('session_code', strtoupper($sessionCode))
            ->first();

        if (! $session) {
            return response()->json(['message' => 'QR session not found.'], 404);
        }

        if (! $session->isPending()) {
            return response()->json(['message' => 'QR session is no longer pending.'], 422);
        }

        if ($session->isExpired()) {
            return response()->json(['message' => 'QR session is expired.'], 422);
        }

        $session->status = AuthQrSession::STATUS_APPROVED;
        $session->approver_user_id = $request->user()->id;
        $session->approved_at = now();
        $session->save();

        return response()->json([
            'status' => 'success',
            'message' => 'QR session approved.',
            'session' => $session,
            'session_code' => $session->session_code,
            'approved_at' => $session->approved_at,
        ]);
    }

    public function exchangeQrSession(Request $request, string $sessionCode): JsonResponse
    {
        if (! (bool) config('biometric.features.qr_auth', true)) {
            return response()->json(['message' => 'QR authentication is disabled.'], 503);
        }

        $validated = $request->validate([
            'challenge' => ['required', 'string', 'min:16'],
        ]);

        $session = AuthQrSession::query()
            ->where('session_code', strtoupper($sessionCode))
            ->first();

        if (! $session) {
            return response()->json(['message' => 'QR session not found.'], 404);
        }

        if ($session->isExpired()) {
            return response()->json(['message' => 'QR session is expired.'], 422);
        }

        if (! $session->isApproved()) {
            return response()->json(['message' => 'QR session is not approved.'], 422);
        }

        if ($session->isExchanged() || $session->used_at !== null) {
            return response()->json(['message' => 'QR session has already been exchanged.'], 422);
        }

        if (! hash_equals((string) $session->challenge, (string) $validated['challenge'])) {
            return response()->json(['message' => 'Invalid QR challenge.'], 403);
        }

        $user = User::find($session->requester_user_id);

        if (! $user) {
            return response()->json(['message' => 'Requester account not found.'], 404);
        }

        $session->status = AuthQrSession::STATUS_EXCHANGED;
        $session->used_at = now();
        $session->save();

        $token = $user->createToken('qr_exchange')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'access_token' => $token,
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
            'session_code' => $session->session_code,
            'session_status' => $session->status,
        ]);
    }

    private function persistFaceEnrollment(User $user, string $faceProbe): array
    {
        $extractResult = $this->aiFaceService->extractEmbedding($faceProbe);
        $provider = (string) ($extractResult['provider'] ?? '');

        if ($this->isFallbackProvider($provider) && ! $this->isDevFaceFallbackAllowed()) {
            return [
                'ok' => false,
                'status' => 503,
                'message' => 'Real Face ID provider is unavailable. Enrollment is blocked without a real model.',
                'error' => 'face_provider_fallback_blocked',
            ];
        }

        $embedding = $extractResult['embedding'] ?? null;

        if (! is_array($embedding) || $embedding === []) {
            $failure = $this->resolveExtractFailure($extractResult);

            return [
                'ok' => false,
                'status' => $failure['status'],
                'message' => $failure['message'],
                'error' => $failure['error'],
            ];
        }

        $storedFace = $this->storeFacePreview($user->id, $faceProbe);
        if (! $storedFace['ok']) {
            return [
                'ok' => false,
                'status' => 422,
                'message' => 'Unable to store face image preview.',
                'error' => $storedFace['error'],
            ];
        }

        $user->forceFill([
            'face_embedding' => json_encode($embedding),
            'face_embedding_updated_at' => now(),
            'biometric_enabled' => true,
            'biometric_face_image_path' => $storedFace['path'],
        ]);

        $user->save();

        return [
            'ok' => true,
            'status' => 200,
            'message' => null,
            'error' => null,
            'provider' => $provider !== '' ? $provider : null,
            'face_image_url' => Storage::disk('public')->url($storedFace['path']),
        ];
    }

    private function isFallbackProvider(?string $provider): bool
    {
        return str_contains(strtolower((string) $provider), 'fallback');
    }

    private function isDevFaceFallbackAllowed(): bool
    {
        return app()->environment('local')
            && (bool) config('app.debug')
            && (bool) config('biometric.face_ai.allow_dev_fallback', false);
    }

    private function storeFacePreview(int $userId, string $faceProbe): array
    {
        $parsed = $this->parseImageData($faceProbe);

        if (! $parsed['ok']) {
            return [
                'ok' => false,
                'error' => 'invalid_face_probe_image',
            ];
        }

        $fileName = now()->format('YmdHis').'_'.Str::lower(Str::random(8)).'.'.$parsed['extension'];
        $path = 'biometric/faces/'.$userId.'/'.$fileName;

        Storage::disk('public')->put($path, $parsed['binary']);

        return [
            'ok' => true,
            'path' => $path,
        ];
    }

    private function parseImageData(string $faceProbe): array
    {
        if (preg_match('/^data:image\/(\w+);base64,(.+)$/', $faceProbe, $matches) === 1) {
            $extension = strtolower($matches[1]);
            $binary = base64_decode($matches[2], true);

            if ($binary === false) {
                return ['ok' => false];
            }

            return [
                'ok' => true,
                'binary' => $binary,
                'extension' => in_array($extension, ['jpg', 'jpeg', 'png', 'webp'], true) ? $extension : 'jpg',
            ];
        }

        $binary = base64_decode($faceProbe, true);

        if ($binary === false) {
            return ['ok' => false];
        }

        return [
            'ok' => true,
            'binary' => $binary,
            'extension' => 'jpg',
        ];
    }

    private function resolveExtractFailure(array $extractResult): array
    {
        $rawError = (string) ($extractResult['error'] ?? 'extract_failed');
        $normalizedError = strtolower(trim($rawError));

        if ($normalizedError === 'no_face_detected') {
            return [
                'status' => 422,
                'message' => 'Aucun visage detecte. Rapprochez-vous de la camera et assurez un bon eclairage.',
                'error' => $rawError,
            ];
        }

        if ($normalizedError === 'face_score_too_low') {
            return [
                'status' => 422,
                'message' => 'Visage detecte mais qualite insuffisante. Reprenez la capture bien en face de la camera.',
                'error' => $rawError,
            ];
        }

        if ($normalizedError === 'invalid_image_data' || $normalizedError === 'empty_image_payload') {
            return [
                'status' => 422,
                'message' => 'Image de capture invalide. Reessayez la prise de photo.',
                'error' => $rawError,
            ];
        }

        if ($normalizedError === 'embedding_unavailable') {
            return [
                'status' => 422,
                'message' => 'Le fournisseur Face ID n a pas renvoye d embedding valide.',
                'error' => $rawError,
            ];
        }

        if (
            str_contains($normalizedError, 'failed to connect')
            || str_contains($normalizedError, 'connection refused')
            || str_contains($normalizedError, 'timed out')
            || str_contains($normalizedError, 'curl error 7')
            || str_contains($normalizedError, 'curl error 28')
            || str_contains($normalizedError, 'could not resolve host')
        ) {
            return [
                'status' => 503,
                'message' => 'Service Face ID indisponible. Demarrez le serveur AI puis reessayez.',
                'error' => $rawError,
            ];
        }

        return [
            'status' => 422,
            'message' => 'Unable to extract a face embedding.',
            'error' => $rawError,
        ];
    }

    private function generateSessionCode(): string
    {
        do {
            $code = strtoupper(Str::random(10));
        } while (AuthQrSession::query()->where('session_code', $code)->exists());

        return $code;
    }
}
