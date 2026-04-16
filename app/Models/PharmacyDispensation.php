<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PharmacyDispensation extends Model
{
    use HasFactory;

    protected $fillable = [
        'ordonnance_id',
        'ordonnance_ligne_id',
        'product_id',
        'pharmacien_user_id',
        'quantity',
        'dispensed_at',
        'status',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'float',
            'dispensed_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function ordonnance(): BelongsTo
    {
        return $this->belongsTo(Ordonnance::class, 'ordonnance_id');
    }

    public function ordonnanceLigne(): BelongsTo
    {
        return $this->belongsTo(OrdonnanceLigne::class, 'ordonnance_ligne_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(PharmacyProduct::class, 'product_id');
    }

    public function pharmacien(): BelongsTo
    {
        return $this->belongsTo(User::class, 'pharmacien_user_id');
    }
}
