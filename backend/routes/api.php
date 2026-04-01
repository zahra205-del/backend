<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PatientPortalController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/patient/portal-data', [PatientPortalController::class, 'portalData']);
    Route::post('/patient/appointments', [PatientPortalController::class, 'storeAppointment']);
});
