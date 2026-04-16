<?php

namespace App\Services\Biometric;

use Illuminate\Support\Facades\Http;
use Throwable;

class AiFaceService
{
    public function extractEmbedding(string $probeImage): array
    {
        $driver = (string) config('biometric.face_ai.driver', 'http');

        if ($driver === 'http') {
            $result = $this->extractEmbeddingHttp($probeImage);

            if ($result['embedding'] !== null || ! $this->canUseFallback()) {
                return $result;
            }
        }

        return $this->extractEmbeddingFallback($probeImage);
    }

    public function verify(string $probeImage, array $candidates, ?float $threshold = null, ?string $requestId = null): array
    {
        $effectiveThreshold = $threshold ?? (float) config('biometric.face_ai.threshold', 0.6);
        $driver = (string) config('biometric.face_ai.driver', 'http');

        if ($driver === 'http') {
            $result = $this->verifyHttp($probeImage, $candidates, $effectiveThreshold, $requestId);

            if ($result['error'] === null || ! $this->canUseFallback()) {
                return $result;
            }
        }

        return $this->verifyFallback($probeImage, $candidates, $effectiveThreshold, $requestId);
    }

    private function extractEmbeddingHttp(string $probeImage): array
    {
        $start = microtime(true);

        try {
            $response = Http::timeout((int) config('biometric.face_ai.timeout', 10))
                ->acceptJson()
                ->post($this->extractUrl(), [
                    'probe_image' => $probeImage,
                ]);

            $json = $response->json();

            if ($response->failed()) {
                return [
                    'embedding' => null,
                    'provider' => data_get($json, 'provider', 'face-ai-http'),
                    'latency_ms' => (int) ((microtime(true) - $start) * 1000),
                    'error' => data_get($json, 'error', 'face_ai_extract_failed'),
                ];
            }

            $embedding = data_get($json, 'embedding');

            return [
                'embedding' => is_array($embedding) ? $embedding : null,
                'provider' => data_get($json, 'provider', 'face-ai-http'),
                'latency_ms' => (int) ((microtime(true) - $start) * 1000),
                'error' => data_get($json, 'error'),
            ];
        } catch (Throwable $exception) {
            return [
                'embedding' => null,
                'provider' => 'face-ai-http',
                'latency_ms' => (int) ((microtime(true) - $start) * 1000),
                'error' => $exception->getMessage(),
            ];
        }
    }

    private function verifyHttp(string $probeImage, array $candidates, float $threshold, ?string $requestId = null): array
    {
        $start = microtime(true);

        try {
            $response = Http::timeout((int) config('biometric.face_ai.timeout', 10))
                ->acceptJson()
                ->post($this->verifyUrl(), [
                    'probe_image' => $probeImage,
                    'candidates' => $candidates,
                    'threshold' => $threshold,
                    'request_id' => $requestId,
                ]);

            $json = $response->json();

            if ($response->failed()) {
                return [
                    'matched' => false,
                    'user_id' => null,
                    'score' => null,
                    'threshold' => $threshold,
                    'provider' => data_get($json, 'provider', 'face-ai-http'),
                    'request_id' => data_get($json, 'request_id', $requestId),
                    'candidates_evaluated' => count($candidates),
                    'latency_ms' => (int) ((microtime(true) - $start) * 1000),
                    'error' => data_get($json, 'error', 'face_ai_verify_failed'),
                ];
            }

            return [
                'matched' => (bool) data_get($json, 'matched', false),
                'user_id' => data_get($json, 'user_id'),
                'score' => data_get($json, 'score'),
                'threshold' => (float) data_get($json, 'threshold', $threshold),
                'provider' => data_get($json, 'provider', 'face-ai-http'),
                'request_id' => data_get($json, 'request_id', $requestId),
                'candidates_evaluated' => (int) data_get($json, 'candidates_evaluated', count($candidates)),
                'latency_ms' => (int) ((microtime(true) - $start) * 1000),
                'error' => data_get($json, 'error'),
            ];
        } catch (Throwable $exception) {
            return [
                'matched' => false,
                'user_id' => null,
                'score' => null,
                'threshold' => $threshold,
                'provider' => 'face-ai-http',
                'request_id' => $requestId,
                'candidates_evaluated' => count($candidates),
                'latency_ms' => (int) ((microtime(true) - $start) * 1000),
                'error' => $exception->getMessage(),
            ];
        }
    }

    private function extractEmbeddingFallback(string $probeImage): array
    {
        $start = microtime(true);
        $vector = $this->hashVector($probeImage);

        return [
            'embedding' => $vector,
            'provider' => 'fallback-hash',
            'latency_ms' => (int) ((microtime(true) - $start) * 1000),
            'error' => null,
        ];
    }

    private function verifyFallback(string $probeImage, array $candidates, float $threshold, ?string $requestId = null): array
    {
        $start = microtime(true);
        $probe = $this->hashVector($probeImage);

        $bestScore = -1.0;
        $bestUserId = null;

        foreach ($candidates as $candidate) {
            $embedding = $candidate['embedding'] ?? null;
            $userId = $candidate['user_id'] ?? null;

            if (! is_array($embedding) || $userId === null) {
                continue;
            }

            $score = $this->cosineSimilarity($probe, $this->normalizeVector($embedding));
            if ($score > $bestScore) {
                $bestScore = $score;
                $bestUserId = $userId;
            }
        }

        $matched = $bestUserId !== null && $bestScore >= $threshold;

        return [
            'matched' => $matched,
            'user_id' => $matched ? $bestUserId : null,
            'score' => $bestScore >= 0 ? round($bestScore, 6) : null,
            'threshold' => $threshold,
            'provider' => 'fallback-hash',
            'request_id' => $requestId,
            'candidates_evaluated' => count($candidates),
            'latency_ms' => (int) ((microtime(true) - $start) * 1000),
            'error' => null,
        ];
    }

    private function verifyUrl(): string
    {
        return (string) config('biometric.face_ai.url').(string) config('biometric.face_ai.endpoint', '/verify');
    }

    private function extractUrl(): string
    {
        return (string) config('biometric.face_ai.url').(string) config('biometric.face_ai.extract_endpoint', '/extract');
    }

    private function canUseFallback(): bool
    {
        $fallbackEnabled = (bool) config('biometric.face_ai.fallback', false);

        if (! $fallbackEnabled) {
            return false;
        }

        return app()->environment('local')
            && (bool) config('app.debug')
            && (bool) config('biometric.face_ai.allow_dev_fallback', false);
    }

    private function hashVector(string $input, int $dimensions = 128): array
    {
        $seed = hash('sha256', trim($input));
        $values = [];
        $cursor = $seed;

        while (count($values) < $dimensions) {
            $cursor = hash('sha256', $cursor, true);

            for ($i = 0; $i < strlen($cursor) && count($values) < $dimensions; $i++) {
                $byte = ord($cursor[$i]);
                $values[] = ($byte / 255) * 2 - 1;
            }
        }

        return $this->normalizeVector($values);
    }

    private function normalizeVector(array $vector): array
    {
        $sumSquares = 0.0;

        foreach ($vector as $value) {
            if (! is_numeric($value)) {
                continue;
            }

            $sumSquares += (float) $value * (float) $value;
        }

        if ($sumSquares <= 0.0) {
            return array_fill(0, count($vector), 0.0);
        }

        $norm = sqrt($sumSquares);

        return array_map(static fn ($value): float => (float) $value / $norm, $vector);
    }

    private function cosineSimilarity(array $left, array $right): float
    {
        $length = min(count($left), count($right));

        if ($length === 0) {
            return -1.0;
        }

        $dot = 0.0;

        for ($i = 0; $i < $length; $i++) {
            $dot += (float) $left[$i] * (float) $right[$i];
        }

        return max(-1.0, min(1.0, $dot));
    }
}
