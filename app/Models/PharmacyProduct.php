<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PharmacyProduct extends Model
{
    use HasFactory;

    protected $fillable = [
        'sku',
        'name',
        'category',
        'unit',
        'description',
        'batch_number',
        'expiration_date',
        'current_stock',
        'min_stock',
        'max_stock',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'expiration_date' => 'date',
            'current_stock' => 'float',
            'min_stock' => 'float',
            'max_stock' => 'float',
            'is_active' => 'boolean',
        ];
    }

    public function movements(): HasMany
    {
        return $this->hasMany(PharmacyStockMovement::class, 'product_id');
    }

    public function ordonnanceLignes(): HasMany
    {
        return $this->hasMany(OrdonnanceLigne::class, 'product_id');
    }

    public function dispensations(): HasMany
    {
        return $this->hasMany(PharmacyDispensation::class, 'product_id');
    }

    public function getIsLowStockAttribute(): bool
    {
        return $this->current_stock <= $this->min_stock;
    }
}
