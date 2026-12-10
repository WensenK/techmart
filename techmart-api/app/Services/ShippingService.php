<?php

namespace App\Services;

use Illuminate\Support\Collection;

/**
 * Pilihan pengiriman saat checkout.
 * - Jika BITESHIP_API_KEY diisi: ongkir asli dari Biteship berdasarkan kode pos & berat keranjang.
 * - Jika kosong: tarif tetap di bawah (cadangan untuk development tanpa internet/API key).
 */
class ShippingService
{
    public const FLAT_OPTIONS = [
        ['code' => 'jne-reg',     'courier' => 'JNE',     'service' => 'Reguler', 'etd' => '2-4 hari', 'cost' => 20000],
        ['code' => 'jne-yes',     'courier' => 'JNE',     'service' => 'YES',     'etd' => '1 hari',   'cost' => 38000],
        ['code' => 'sicepat-reg', 'courier' => 'SiCepat', 'service' => 'REG',     'etd' => '2-3 hari', 'cost' => 18000],
        ['code' => 'jnt-ez',      'courier' => 'J&T',     'service' => 'EZ',      'etd' => '2-3 hari', 'cost' => 19000],
    ];

    public function __construct(private BiteshipService $biteship)
    {
    }

    public function provider(): string
    {
        return $this->biteship->enabled() ? 'biteship' : 'flat';
    }

    /**
     * @param  Collection<int, \App\Models\CartItem>  $cartItems  dengan relasi product
     */
    public function options(string $postalCode, Collection $cartItems, ?string $areaId = null): array
    {
        if (! $this->biteship->enabled()) {
            return self::FLAT_OPTIONS;
        }

        return $this->biteship->rates($postalCode, $this->items($cartItems), $areaId);
    }

    /** Cari pilihan yang dikirim pembeli. Harga selalu diambil ulang dari server, bukan dari browser. */
    public function find(string $code, string $postalCode, Collection $cartItems, ?string $areaId = null): ?array
    {
        return collect($this->options($postalCode, $cartItems, $areaId))->firstWhere('code', $code);
    }

    private function items(Collection $cartItems): array
    {
        return $cartItems->map(fn ($cartItem) => [
            'name' => $cartItem->product->name,
            'value' => (int) $cartItem->product->price,
            'quantity' => (int) $cartItem->quantity,
            'weight' => max(1, (int) $cartItem->product->weight),
            'category' => 'electronic',
        ])->values()->all();
    }
}
