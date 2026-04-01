<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PatientRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'age',
        'groupe_sanguin',
        'allergies',
        'maladies_chroniques',
        'antecedents',
        'vaccins',
    ];

    protected function casts(): array
    {
        return [
            'allergies' => 'array',
            'maladies_chroniques' => 'array',
            'antecedents' => 'array',
            'vaccins' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
