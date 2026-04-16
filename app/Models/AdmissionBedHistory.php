<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class AdmissionBedHistory extends Model
{
    /** @use HasFactory */
    use HasFactory;

    protected $table = 'admission_bed_history';

    protected $fillable = [
        'admission_id',
        'bed_id',
        'admitted_to_bed_at',
        'discharged_from_bed_at',
        'notes',
    ];

    protected $casts = [
        'admitted_to_bed_at' => 'datetime',
        'discharged_from_bed_at' => 'datetime',
    ];

    /**
     * Get the admission this record belongs to
     */
    public function admission(): BelongsTo
    {
        return $this->belongsTo(Admission::class);
    }

    /**
     * Get the bed this history record refers to
     */
    public function bed(): BelongsTo
    {
        return $this->belongsTo(Bed::class);
    }

    /**
     * Check if patient is currently in this bed
     */
    public function isCurrent(): bool
    {
        return $this->discharged_from_bed_at === null;
    }

    /**
     * Get duration in this bed (in hours)
     */
    public function getDurationHoursAttribute(): ?float
    {
        if (!$this->discharged_from_bed_at) {
            return now()->diffInHours($this->admitted_to_bed_at);
        }

        return $this->discharged_from_bed_at->diffInHours($this->admitted_to_bed_at);
    }

    /**
     * Scope to get active (current) bed placements
     */
    public function scopeActive($query)
    {
        return $query->whereNull('discharged_from_bed_at');
    }

    /**
     * Scope to get past bed placements
     */
    public function scopeArchived($query)
    {
        return $query->whereNotNull('discharged_from_bed_at');
    }

    /**
     * Scope to get history for admission
     */
    public function scopeForAdmission($query, $admissionId)
    {
        return $query->where('admission_id', $admissionId);
    }

    /**
     * Scope to get history for bed
     */
    public function scopeForBed($query, $bedId)
    {
        return $query->where('bed_id', $bedId);
    }
}
