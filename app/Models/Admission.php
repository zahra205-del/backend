<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Admission extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'bed_id',
        'service_id',
        'room_id',
        'admitted_at',
        'discharged_at',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'admitted_at' => 'datetime',
            'discharged_at' => 'datetime',
        ];
    }

    const STATUS_ADMITTED = 'admitted';
    const STATUS_DISCHARGED = 'discharged';
    const STATUS_TRANSFERRED = 'transferred';

    /**
     * Get the patient associated with this admission
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Get the service associated with this admission
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /**
     * Get the room associated with this admission
     */
    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    /**
     * Get the bed associated with this admission
     */
    public function bed(): BelongsTo
    {
        return $this->belongsTo(Bed::class);
    }

    /**
     * Get all bed history records for this admission
     */
    public function bedHistory(): HasMany
    {
        return $this->hasMany(AdmissionBedHistory::class);
    }

    /**
     * Get current bed placement (active history record)
     */
    public function currentBedPlacement()
    {
        return $this->bedHistory()
            ->whereNull('discharged_from_bed_at')
            ->latest('admitted_to_bed_at')
            ->first();
    }

    /**
     * Check if admission is currently active
     */
    public function isActive(): bool
    {
        return $this->status === self::STATUS_ADMITTED && $this->discharged_at === null;
    }

    /**
     * Get admission duration (in days)
     */
    public function getDurationDaysAttribute(): int
    {
        $endDate = $this->discharged_at ?? now();
        return $this->admitted_at->diffInDays($endDate);
    }

    /**
     * Scope to get active admissions
     */
    public function scopeActive($query)
    {
        return $query->where('status', self::STATUS_ADMITTED)
            ->whereNull('discharged_at');
    }

    /**
     * Scope to get admissions by service
     */
    public function scopeByService($query, $serviceId)
    {
        return $query->where('service_id', $serviceId);
    }

    /**
     * Scope to get admissions by patient
     */
    public function scopeByPatient($query, $patientId)
    {
        return $query->where('patient_id', $patientId);
    }
}
