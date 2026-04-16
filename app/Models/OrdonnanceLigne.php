<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class OrdonnanceLigne extends Model
{
    use HasFactory;

    protected $table = 'ordonnance_lignes';

    protected $fillable = [
        'ordonnance_id',
        'product_id',
        'product_label',
        'posologie',
        'quantite',
        'quantite_dispensee',
        'duree',
        'instructions',
    ];

    protected function casts(): array
    {
        return [
            'quantite' => 'float',
            'quantite_dispensee' => 'float',
        ];
    }

    public function ordonnance(): BelongsTo
    {
        return $this->belongsTo(Ordonnance::class, 'ordonnance_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(PharmacyProduct::class, 'product_id');
    }

    public function dispensations(): HasMany
    {
        return $this->hasMany(PharmacyDispensation::class, 'ordonnance_ligne_id');
    }
}
