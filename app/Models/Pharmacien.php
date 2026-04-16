<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pharmacien extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'numero_ordre',
        'telephone',
        'adresse',
        'pharmacie_nom',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
