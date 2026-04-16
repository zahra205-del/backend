<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PharmacyStockMovement extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'movement_type',
        'quantity_change',
        'stock_before',
        'stock_after',
        'reason',
        'reference_type',
        'reference_id',
        'performed_by',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'quantity_change' => 'float',
            'stock_before' => 'float',
            'stock_after' => 'float',
            'meta' => 'array',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(PharmacyProduct::class, 'product_id');
    }

    public function performer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'performed_by');
    }
}
