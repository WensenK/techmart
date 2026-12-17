<?php

return [
    /*
    | Jeda antar event di simulator tracking (menit). Dengan jeda 2 menit, paket sampai dalam sekitar 10 menit.
    */
    'step_minutes' => (int) env('TRACKING_SIM_STEP_MINUTES', 2),

    // Lokasi gudang asal pengiriman
    'origin' => env('TRACKING_ORIGIN', 'Jakarta Barat'),
];
