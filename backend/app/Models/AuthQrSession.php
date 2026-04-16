<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuthQrSession extends Model
{
    use HasFactory;

    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_EXCHANGED = 'exchanged';

    protected $fillable = [
        'requester_user_id',
        'approver_user_id',
        'session_code',
        'status',
        'challenge',
        'payload',
        'approved_at',
        'expires_at',
        'used_at',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'meta' => 'array',
            'approved_at' => 'datetime',
            'expires_at' => 'datetime',
            'used_at' => 'datetime',
        ];
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_user_id');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approver_user_id');
    }

    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING
            && $this->used_at === null
            && ! $this->isExpired();
    }

    public function isApproved(): bool
    {
        return $this->status === self::STATUS_APPROVED
            && $this->approved_at !== null;
    }

    public function isExchanged(): bool
    {
        return $this->status === self::STATUS_EXCHANGED;
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->lte(now());
    }
}
