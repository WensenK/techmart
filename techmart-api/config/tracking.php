<?php

return [
    /*
    | Simulator tracking (mode sandbox).
    | Setelah admin mengirim pesanan, event perjalanan paket dijadwalkan otomatis
    | dengan jeda berikut (menit). Default 2 menit → paket "sampai" ±10 menit.
    | Ubah ke angka lebih besar untuk simulasi yang lebih realistis.
    */
    'step_minutes' => (int) env('TRACKING_SIM_STEP_MINUTES', 2),

    // Lokasi gudang asal pengiriman
    'origin' => env('TRACKING_ORIGIN', 'Jakarta Barat'),
];
