<?php

return [
    'features' => [
        'face_auth' => env('FACE_AUTH_ENABLED', true),
        'qr_auth' => env('QR_AUTH_ENABLED', true),
    ],

    'face_ai' => [
        'driver' => env('FACE_AI_DRIVER', 'http'),
        'url' => rtrim(env('FACE_AI_URL', 'http://127.0.0.1:8001'), '/'),
        'endpoint' => env('FACE_AI_ENDPOINT', '/verify'),
        'extract_endpoint' => env('FACE_AI_EXTRACT_ENDPOINT', '/extract'),
        'timeout' => (int) env('FACE_AI_TIMEOUT', 10),
        'threshold' => (float) env('FACE_MATCH_THRESHOLD', 0.6),
        'fallback' => env('FACE_AI_FALLBACK', false),
        'allow_dev_fallback' => env('FACE_AI_ALLOW_DEV_FALLBACK', false),
    ],

    'tokens' => [
        'ttl' => (int) env('BIOMETRIC_TOKEN_TTL', 120),
    ],

    'sensitive' => [
        'allow_dev_fallback' => env('SENSITIVE_FACE_ALLOW_DEV_FALLBACK', false),
    ],

    'qr' => [
        'session_ttl' => (int) env('QR_SESSION_TTL', 300),
    ],
];
