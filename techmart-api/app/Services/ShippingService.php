<?php

namespace App\Services;

/**
 * Ongkir sederhana (tarif tetap). Nanti bisa diganti dengan API RajaOngkir/Biteship
 * saat fitur tracking ditambahkan.
 */
class ShippingService
{
    public const OPTIONS = [
        ['code' => 'jne-reg',    'courier' => 'JNE',      'service' => 'Reguler',  'etd' => '2-4 hari', 'cost' => 20000],
        ['code' => 'jne-yes',    'courier' => 'JNE',      'service' => 'YES',      'etd' => '1 hari',   'cost' => 38000],
        ['code' => 'sicepat-reg','courier' => 'SiCepat',  'service' => 'REG',      'etd' => '2-3 hari', 'cost' => 18000],
        ['code' => 'jnt-ez',     'courier' => 'J&T',      'service' => 'EZ',       'etd' => '2-3 hari', 'cost' => 19000],
    ];

    public static function all(): array
    {
        return self::OPTIONS;
    }

    public static function codes(): array
    {
        return array_column(self::OPTIONS, 'code');
    }

    public static function find(string $code): ?array
    {
        foreach (self::OPTIONS as $option) {
            if ($option['code'] === $code) {
                return $option;
            }
        }

        return null;
    }
}
