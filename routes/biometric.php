<?php

use App\Http\Controllers\BiometricAuthController;
use Illuminate\Support\Facades\Route;

Route::post('/enroll-face', [BiometricAuthController::class, 'enrollFace'])->middleware('auth:sanctum');
Route::post('/refresh-face', [BiometricAuthController::class, 'refreshFace'])->middleware('auth:sanctum');
Route::post('/face-login', [BiometricAuthController::class, 'faceLogin']);

Route::post('/qr/sessions', [BiometricAuthController::class, 'createQrSession']);
Route::get('/qr/sessions/{sessionCode}', [BiometricAuthController::class, 'qrSessionStatus']);
Route::post('/qr/sessions/{sessionCode}/approve', [BiometricAuthController::class, 'approveQrSession'])
    ->middleware(['auth:sanctum', 'role:admin,doctor']);
Route::post('/qr/sessions/{sessionCode}/exchange', [BiometricAuthController::class, 'exchangeQrSession']);
