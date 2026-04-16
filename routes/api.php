<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\ConsultationController;
use App\Http\Controllers\DoctorController;
use App\Http\Controllers\AdmissionController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PatientController;
use App\Http\Controllers\PatientPortalController;
use App\Http\Controllers\OrdonnanceController;
use App\Http\Controllers\ReceptionOrientationController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\RoomController;
use App\Http\Controllers\BedController;
use App\Http\Controllers\DirectorDashboardController;
use App\Http\Controllers\PharmacyController;
use App\Http\Controllers\MessagingController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::prefix('biometric')->group(base_path('routes/biometric.php'));

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/patient/portal-data', [PatientPortalController::class, 'portalData']);
    Route::post('/patient/medical-access/verify-face', [PatientPortalController::class, 'verifyMedicalAccessFace']);
    Route::get('/patient/medical-data', [PatientPortalController::class, 'medicalData']);
    Route::post('/patient/appointments', [PatientPortalController::class, 'storeAppointment']);

    Route::get('/notifications/me', [NotificationController::class, 'myIndex']);
    Route::patch('/notifications/me/read-all', [NotificationController::class, 'markAllMineAsRead']);
    Route::patch('/notifications/me/{id}/read', [NotificationController::class, 'markMineAsRead']);

    Route::middleware('role:admin,doctor,receptionniste,infirmier,infirmiere,pharmacien')->group(function (): void {
        // Services - Read access for all roles
        Route::get('/services', [ServiceController::class, 'index']);
        Route::get('/services/{id}', [ServiceController::class, 'show']);
        Route::get('/services/{id}/occupancy', [ServiceController::class, 'occupancy']);

        // Rooms - Read access for all roles
        Route::get('/rooms', [RoomController::class, 'index']);
        Route::get('/rooms/{id}', [RoomController::class, 'show']);
        Route::get('/services/{serviceId}/rooms', [RoomController::class, 'getByService']);

        // Beds - Read access for all roles
        Route::get('/beds', [BedController::class, 'index']);
        Route::get('/beds/{id}', [BedController::class, 'show']);
        Route::get('/beds/available/by-room/{roomId}', [BedController::class, 'getAvailableByRoom']);
        Route::get('/beds/available/by-service/{serviceId}', [BedController::class, 'getAvailableByService']);
    });

    Route::middleware('role:admin,directeur,pharmacien')->group(function (): void {
        // Pharmacy - Read access aligned with pharmacy.read permission roles
        Route::get('/pharmacy/products', [PharmacyController::class, 'products']);
        Route::get('/pharmacy/products/expired', [PharmacyController::class, 'expiredProducts']);
        Route::get('/pharmacy/movements', [PharmacyController::class, 'movements']);
        Route::get('/pharmacy/alerts/low-stock', [PharmacyController::class, 'lowStockAlerts']);
    });

    Route::middleware('role:admin,receptionniste')->group(function (): void {
        // Services - CRUD for admin and receptionniste
        Route::post('/services', [ServiceController::class, 'store']);
        Route::patch('/services/{id}', [ServiceController::class, 'update']);
        Route::delete('/services/{id}', [ServiceController::class, 'destroy']);

        // Rooms - CRUD for admin and receptionniste
        Route::post('/rooms', [RoomController::class, 'store']);
        Route::patch('/rooms/{id}', [RoomController::class, 'update']);
        Route::delete('/rooms/{id}', [RoomController::class, 'destroy']);

        // Beds - CRUD for admin and receptionniste
        Route::post('/beds', [BedController::class, 'store']);
        Route::patch('/beds/{id}', [BedController::class, 'update']);
        Route::patch('/beds/{id}/status', [BedController::class, 'changeStatus']);
        Route::delete('/beds/{id}', [BedController::class, 'destroy']);
    });

    Route::middleware('role:admin,pharmacien')->group(function (): void {
        // Pharmacy - Stock management for authorized pharmacy manager roles only
        Route::post('/pharmacy/products', [PharmacyController::class, 'createProduct']);
        Route::put('/pharmacy/products/{id}', [PharmacyController::class, 'updateProduct']);
        Route::post('/pharmacy/movements', [PharmacyController::class, 'createMovement']);
        Route::post('/pharmacy/stock/in', [PharmacyController::class, 'stockIn']);
        Route::post('/pharmacy/stock/out', [PharmacyController::class, 'stockOut']);
        Route::post('/pharmacy/dispense', [PharmacyController::class, 'dispense']);
    });

    Route::middleware('role:admin,doctor,receptionniste,pharmacien,patient')->group(function (): void {
        Route::get('/ordonnances', [OrdonnanceController::class, 'index']);
        Route::get('/ordonnances/{id}', [OrdonnanceController::class, 'show']);
    });

    Route::middleware('role:admin,doctor')->group(function (): void {
        Route::post('/ordonnances', [OrdonnanceController::class, 'store']);
    });

    Route::middleware('role:admin,doctor,receptionniste')->group(function (): void {
        Route::get('/patients', [PatientController::class, 'index']);
        Route::get('/patients/{id}', [PatientController::class, 'show']);
        Route::get('/admissions', [AdmissionController::class, 'index']);
        Route::post('/admissions', [AdmissionController::class, 'store']);
        Route::patch('/admissions/{id}/status', [AdmissionController::class, 'updateStatus']);

        Route::get('/appointments', [AppointmentController::class, 'index']);
        Route::post('/appointments', [AppointmentController::class, 'store']);
        Route::put('/appointments/{id}', [AppointmentController::class, 'update']);
        Route::patch('/appointments/{id}/status', [AppointmentController::class, 'updateStatus']);
        Route::delete('/appointments/{id}', [AppointmentController::class, 'destroy']);
    });

    Route::middleware('role:admin,doctor,receptionniste')->group(function (): void {
        Route::put('/patients/{id}', [PatientController::class, 'update']);
    });

    Route::middleware('role:admin,doctor')->group(function (): void {
        Route::patch('/patients/{id}/medical-record', [PatientController::class, 'updateMedicalRecord']);
        Route::post('/patients/{id}/analyses', [PatientController::class, 'storeAnalysisScan']);
        Route::patch('/patients/{patientId}/analyses/{analysisId}', [PatientController::class, 'updateAnalysisScan']);
        Route::delete('/patients/{patientId}/analyses/{analysisId}', [PatientController::class, 'destroyAnalysisScan']);
        Route::patch('/admissions/{id}/discharge', [AdmissionController::class, 'discharge']);
    });

    Route::middleware('role:admin,receptionniste')->group(function (): void {
        Route::post('/patients', [PatientController::class, 'store']);

        Route::get('/reception/orientations', [ReceptionOrientationController::class, 'index']);
        Route::post('/reception/orientations', [ReceptionOrientationController::class, 'store']);
        Route::patch('/reception/orientations/{id}/status', [ReceptionOrientationController::class, 'updateStatus']);
        Route::get('/reception/availabilities', [ReceptionOrientationController::class, 'availabilities']);
    });

    Route::middleware('role:admin')->group(function (): void {
        Route::delete('/patients/{id}', [PatientController::class, 'destroy']);

        Route::get('/admin/dashboard', [AdminDashboardController::class, 'stats']);

        Route::get('/admin/users', [AdminUserController::class, 'index']);
        Route::post('/admin/users', [AdminUserController::class, 'store']);
        Route::put('/admin/users/{id}', [AdminUserController::class, 'update']);
        Route::delete('/admin/users/{id}', [AdminUserController::class, 'destroy']);
        Route::patch('/admin/users/{id}/toggle-active', [AdminUserController::class, 'toggleActive']);

        Route::get('/admin/roles', [RoleController::class, 'index']);
        Route::post('/admin/roles', [RoleController::class, 'store']);
        Route::post('/admin/roles/assign/{userId}', [RoleController::class, 'assignToUser']);

        Route::get('/admin/logs', [AuditLogController::class, 'index']);

        Route::get('/admin/notifications', [NotificationController::class, 'index']);
        Route::post('/admin/notifications', [NotificationController::class, 'store']);
        Route::patch('/admin/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
    });

    Route::middleware('role:directeur')->group(function (): void {
        Route::get('/directeur/dashboard', [DirectorDashboardController::class, 'stats']);
    });

    Route::middleware('role:patient,receptionniste,infirmier,infirmiere,pharmacien')->group(function (): void {
        Route::get('/conversations', [MessagingController::class, 'conversations']);
        Route::get('/conversations/{id}', [MessagingController::class, 'showConversation']);
        Route::get('/messages/{conversationId}', [MessagingController::class, 'messages']);
        Route::post('/messages', [MessagingController::class, 'storeMessage']);
    });

    Route::middleware('role:doctor')->group(function (): void {
        Route::get('/doctor/patients', [DoctorController::class, 'patients']);
        Route::get('/doctor/patients/{id}', [DoctorController::class, 'patientDetails']);
        Route::get('/doctor/notifications', [DoctorController::class, 'notifications']);
        Route::patch('/doctor/notifications/{id}/read', [DoctorController::class, 'markNotificationRead']);
        Route::patch('/doctor/notifications/read-all', [DoctorController::class, 'markAllNotificationsRead']);

        Route::post('/consultations', [ConsultationController::class, 'store']);
        Route::get('/consultations/patient/{id}', [ConsultationController::class, 'byPatient']);
    });
});
