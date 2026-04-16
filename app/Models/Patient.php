<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;

class Patient extends User
{
    protected static function booted(): void
    {
        static::addGlobalScope('patient_role', function (Builder $builder): void {
            $builder->where('role', 'patient');
        });
    }

    public function medicalRecord()
    {
        return $this->hasOne(MedicalRecord::class, 'patient_id');
    }

    public function consultations()
    {
        return $this->hasMany(Consultation::class, 'patient_id');
    }

    public function doctors()
    {
        return $this->belongsToMany(User::class, 'doctor_patient', 'patient_id', 'doctor_id')
            ->where('role', 'medecin')
            ->withTimestamps();
    }
}
