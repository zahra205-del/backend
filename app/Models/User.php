<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'role', 'is_active'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'role_user')->withTimestamps();
    }

    public function notificationRecipients(): HasMany
    {
        return $this->hasMany(NotificationRecipient::class, 'user_id');
    }

    public function doctorPatients(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'doctor_patient', 'doctor_id', 'patient_id')
            ->where('role', 'patient')
            ->withPivot('attached_at')
            ->withTimestamps();
    }

    public function patientDoctors(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'doctor_patient', 'patient_id', 'doctor_id')
            ->where('role', 'medecin')
            ->withPivot('attached_at')
            ->withTimestamps();
    }

    public function medicalRecord(): HasOne
    {
        return $this->hasOne(MedicalRecord::class, 'patient_id');
    }

    public function patientProfile(): HasOne
    {
        return $this->hasOne(PatientProfile::class, 'user_id');
    }

    public function medecinProfile(): HasOne
    {
        return $this->hasOne(Medecin::class, 'user_id');
    }

    public function pharmacienProfile(): HasOne
    {
        return $this->hasOne(Pharmacien::class, 'user_id');
    }

    public function consultationsAsDoctor(): HasMany
    {
        return $this->hasMany(Consultation::class, 'doctor_id');
    }

    public function consultationsAsPatient(): HasMany
    {
        return $this->hasMany(Consultation::class, 'patient_id');
    }

    public function appointmentsAsDoctor(): HasMany
    {
        return $this->hasMany(Appointment::class, 'doctor_id');
    }

    public function appointmentsAsPatient(): HasMany
    {
        return $this->hasMany(Appointment::class, 'patient_id');
    }

    public function admissions(): HasMany
    {
        return $this->hasMany(Admission::class, 'patient_id');
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(AuditLog::class, 'user_id');
    }

    public function pharmacyDispensations(): HasMany
    {
        return $this->hasMany(PharmacyDispensation::class, 'pharmacien_user_id');
    }

    public function conversationsAsParticipantOne(): HasMany
    {
        return $this->hasMany(Conversation::class, 'participant_one_id');
    }

    public function conversationsAsParticipantTwo(): HasMany
    {
        return $this->hasMany(Conversation::class, 'participant_two_id');
    }

    public function sentMessages(): HasMany
    {
        return $this->hasMany(Message::class, 'sender_id');
    }

    public function receivedMessages(): HasMany
    {
        return $this->hasMany(Message::class, 'receiver_id');
    }
}
