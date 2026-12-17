<?php

return [
    /*
    | Pakai key testing (diawali "biteship_test."). Status order testing diubah dari dashboard Biteship.
    | Kalau kosong, toko memakai ongkir tarif tetap dan simulator tracking.
    */
    'api_key' => env('BITESHIP_API_KEY'),

    'base_url' => env('BITESHIP_BASE_URL', 'https://api.biteship.com/v1'),

    // Kode kurir yang ditawarkan saat checkout (dipisah koma)
    'couriers' => env('BITESHIP_COURIERS', 'jne,sicepat,jnt,anteraja'),

    // Gudang asal pengiriman
    'origin' => [
        'postal_code' => env('BITESHIP_ORIGIN_POSTAL_CODE', '11470'),
        'contact_name' => env('BITESHIP_ORIGIN_CONTACT_NAME', 'Gudang TechMart'),
        'contact_phone' => env('BITESHIP_ORIGIN_CONTACT_PHONE', '081200000000'),
        'address' => env('BITESHIP_ORIGIN_ADDRESS', 'Jl. Contoh No. 1, Jakarta Barat'),
    ],

    // Jeda minimum (detik) antar pengambilan status tracking untuk satu pesanan
    'sync_interval' => (int) env('BITESHIP_SYNC_INTERVAL', 60),
];
