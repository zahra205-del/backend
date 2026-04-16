<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PatientOrientation extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'receptionist_id',
        'doctor_id',
        'target_service',
        'priority',
        'status',
        'orientation_notes',
        'availability_snapshot',
        'oriented_at',
    ];

    protected function casts(): array
    {
        return [
            'availability_snapshot' => 'array',
            'oriented_at' => 'datetime',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    public function receptionist(): BelongsTo
    {
        return $this->belongsTo(User::class, 'receptionist_id');
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }
}
