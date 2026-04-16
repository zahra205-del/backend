<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Analyse extends Model
{
    use HasFactory;

    public const DOCUMENT_TYPE_ANALYSE = 'analyse';
    public const DOCUMENT_TYPE_RADIO = 'radio';

    protected $fillable = [
        'patient_id',
        'consultation_id',
        'document_type',
        'type',
        'date',
        'statut',
        'notes',
        'scan_path',
        'scan_original_name',
        'scan_mime',
        'uploaded_by',
    ];

    protected $casts = [
        'date' => 'date',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class);
    }

    public function uploadedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function scopeAnalyses($query)
    {
        return $query->where('document_type', self::DOCUMENT_TYPE_ANALYSE);
    }

    public function scopeRadios($query)
    {
        return $query->where('document_type', self::DOCUMENT_TYPE_RADIO);
    }
}
