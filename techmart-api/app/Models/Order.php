<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    // Alur normal: pending → paid → processing → shipped → delivered → completed
    public const STATUS_PENDING = 'pending';
    public const STATUS_PAID = 'paid';
    public const STATUS_PROCESSING = 'processing';
    public const STATUS_SHIPPED = 'shipped';
    public const STATUS_DELIVERED = 'delivered';
    public const STATUS_COMPLETED = 'completed';
    // Alur gagal
    public const STATUS_FAILED = 'failed';
    public const STATUS_EXPIRED = 'expired';
    public const STATUS_CANCELLED = 'cancelled';

    /** Status yang berarti pembayaran sudah diterima (dihitung sebagai pendapatan). */
    public const PAID_STATUSES = [
        self::STATUS_PAID,
        self::STATUS_PROCESSING,
        self::STATUS_SHIPPED,
        self::STATUS_DELIVERED,
        self::STATUS_COMPLETED,
    ];

    public const ALL_STATUSES = [
        self::STATUS_PENDING, self::STATUS_PAID, self::STATUS_PROCESSING, self::STATUS_SHIPPED,
        self::STATUS_DELIVERED, self::STATUS_COMPLETED, self::STATUS_FAILED, self::STATUS_EXPIRED,
        self::STATUS_CANCELLED,
    ];

    protected $fillable = [
        'user_id', 'order_code', 'status', 'subtotal', 'shipping_cost', 'total',
        'shipping_name', 'shipping_phone', 'shipping_address', 'shipping_city',
        'shipping_postal_code', 'shipping_area_id', 'courier', 'courier_service', 'courier_code', 'courier_type',
        'tracking_number', 'tracking_provider', 'biteship_order_id', 'biteship_tracking_id',
        'biteship_status', 'tracking_synced_at', 'notes',
        'snap_token', 'snap_redirect_url', 'payment_attempt', 'payment_type', 'transaction_id',
        'paid_at', 'processed_at', 'shipped_at', 'delivered_at', 'completed_at', 'cancelled_at',
        'stock_restored',
    ];

    protected $hidden = ['stock_restored', 'payment_attempt'];

    /** Dikirim ke frontend supaya admin tahu tombol mana yang ditampilkan. */
    protected $appends = ['shipping_provider'];

    protected function casts(): array
    {
        return [
            'subtotal' => 'integer',
            'shipping_cost' => 'integer',
            'total' => 'integer',
            'payment_attempt' => 'integer',
            'paid_at' => 'datetime',
            'processed_at' => 'datetime',
            'shipped_at' => 'datetime',
            'delivered_at' => 'datetime',
            'completed_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'tracking_synced_at' => 'datetime',
            'stock_restored' => 'boolean',
        ];
    }

    // Order dicari lewat order_code di URL, bukan id
    public function getRouteKeyName(): string
    {
        return 'order_code';
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /** Semua event, termasuk event simulator yang dijadwalkan (untuk admin). */
    public function trackings(): HasMany
    {
        return $this->hasMany(OrderTracking::class)->orderBy('occurred_at')->orderBy('id');
    }

    /** Event yang sudah terjadi (untuk pelanggan). */
    public function visibleTrackings(): HasMany
    {
        return $this->trackings()->where('occurred_at', '<=', now());
    }

    /**
     * "biteship" bila ongkirnya dihitung Biteship (punya courier_code), selain itu "simulator".
     * Setelah dikirim, nilai yang tersimpan di tracking_provider yang dipakai.
     */
    public function getShippingProviderAttribute(): string
    {
        return $this->tracking_provider ?? ($this->courier_code ? 'biteship' : 'simulator');
    }

    /**
     * order_id di Midtrans. Midtrans menolak order_id yang sudah pernah dipakai,
     * jadi percobaan ke-2 dan seterusnya diberi akhiran, misalnya "TM-...~2".
     */
    public function midtransId(): string
    {
        return $this->payment_attempt > 1 ? $this->order_code.'~'.$this->payment_attempt : $this->order_code;
    }

    public function isPaid(): bool
    {
        return in_array($this->status, self::PAID_STATUSES, true);
    }

    /** Catat satu event ke timeline pesanan. */
    public function addTracking(string $code, string $description, ?string $location = null, $occurredAt = null): OrderTracking
    {
        return $this->trackings()->create([
            'code' => $code,
            'description' => $description,
            'location' => $location,
            'occurred_at' => $occurredAt ?? now(),
        ]);
    }

    /** Kembalikan stok semua item (sekali saja per order). */
    public function restoreStock(): void
    {
        if ($this->stock_restored) {
            return;
        }

        foreach ($this->items as $item) {
            if ($item->product_id) {
                Product::whereKey($item->product_id)->increment('stock', $item->quantity);
            }
        }

        $this->stock_restored = true;
        $this->save();
    }
}
