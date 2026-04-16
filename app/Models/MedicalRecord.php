<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MedicalRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'age',
        'groupe_sanguin',
        'general_info',
        'antecedents',
        'allergies',
        'maladies_chroniques',
        'vaccins',
        'treatments',
        'medical_history',
        'current_treatments',
    ];

    protected function casts(): array
    {
        return [
            'age' => 'integer',
            'antecedents' => 'array',
            'allergies' => 'array',
            'maladies_chroniques' => 'array',
            'vaccins' => 'array',
            'treatments' => 'array',
            'medical_history' => 'array',
            'current_treatments' => 'array',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }
}
