<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Bed extends Model
{
    /** @use HasFactory */
    use HasFactory;

    protected $fillable = [
        'room_id',
        'service_id',
        'bed_letter',
        'status',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    const STATUS_AVAILABLE = 'available';
    const STATUS_OCCUPIED = 'occupied';
    const STATUS_MAINTENANCE = 'maintenance';
    const STATUS_RESERVED = 'reserved';

    /**
     * Get the room this bed belongs to
     */
    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    /**
     * Get the service this bed belongs to
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /**
     * Get all admissions for this bed
     */
    public function admissions(): HasMany
    {
        return $this->hasMany(Admission::class);
    }

    /**
     * Get admission history for this bed
     */
    public function admissionHistory(): HasMany
    {
        return $this->hasMany(AdmissionBedHistory::class);
    }

    /**
     * Get the current admission if bed is occupied
     */
    public function currentAdmission()
    {
        return $this->admissions()
            ->where('status', 'admitted')
            ->latest('admitted_at')
            ->first();
    }

    /**
     * Get bed full identifier (Room - Bed Letter)
     */
    public function getFullIdentifierAttribute(): string
    {
        return "{$this->room->room_number}-{$this->bed_letter}";
    }

    /**
     * Check if bed is available
     */
    public function isAvailable(): bool
    {
        return $this->status === self::STATUS_AVAILABLE && $this->is_active;
    }

    /**
     * Check if bed is occupied
     */
    public function isOccupied(): bool
    {
        return $this->status === self::STATUS_OCCUPIED;
    }

    /**
     * Mark bed as occupied
     */
    public function markAsOccupied(): bool
    {
        return $this->update(['status' => self::STATUS_OCCUPIED]);
    }

    /**
     * Mark bed as available
     */
    public function markAsAvailable(): bool
    {
        return $this->update(['status' => self::STATUS_AVAILABLE]);
    }

    /**
     * Mark bed as under maintenance
     */
    public function markAsUnderMaintenance(): bool
    {
        return $this->update(['status' => self::STATUS_MAINTENANCE]);
    }

    /**
     * Scope to get available beds
     */
    public function scopeAvailable($query)
    {
        return $query->where('status', self::STATUS_AVAILABLE)
            ->where('is_active', true);
    }

    /**
     * Scope to get occupied beds
     */
    public function scopeOccupied($query)
    {
        return $query->where('status', self::STATUS_OCCUPIED);
    }

    /**
     * Scope to get beds by room
     */
    public function scopeByRoom($query, $roomId)
    {
        return $query->where('room_id', $roomId);
    }

    /**
     * Scope to get beds by service
     */
    public function scopeByService($query, $serviceId)
    {
        return $query->where('service_id', $serviceId);
    }
}
