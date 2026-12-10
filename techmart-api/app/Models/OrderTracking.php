<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderTracking extends Model
{
    protected $fillable = ['order_id', 'code', 'description', 'location', 'occurred_at'];

    protected function casts(): array
    {
        return ['occurred_at' => 'datetime'];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** Hanya event yang waktunya sudah tiba (event simulator masa depan disembunyikan). */
    public function scopeVisible(Builder $query): Builder
    {
        return $query->where('occurred_at', '<=', now());
    }
}
