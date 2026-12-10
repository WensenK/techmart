<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\TrackingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class TrackingController extends Controller
{
    /**
     * GET /api/tracking/{trackingNumber}
     * Lacak paket berdasarkan nomor resi, tanpa login.
     * Hanya data perjalanan paket yang ditampilkan (tanpa alamat lengkap/no. HP).
     */
    public function show(string $trackingNumber, TrackingService $tracking): JsonResponse
    {
        $order = Order::where('tracking_number', strtoupper(trim($trackingNumber)))->firstOrFail();
        $tracking->sync($order);

        $journeyCodes = [
            'manifested', 'pickup', 'picked_up', 'hub_origin', 'in_transit', 'hub_destination',
            'out_for_delivery', 'on_hold', 'returned', 'shipping_failed', 'delivered', 'completed',
        ];

        $events = $order->visibleTrackings()
            ->whereIn('code', $journeyCodes)
            ->get(['code', 'description', 'location', 'occurred_at']);

        return response()->json([
            'data' => [
                'tracking_number' => $order->tracking_number,
                'courier' => $order->courier,
                'courier_service' => $order->courier_service,
                'status' => $order->refresh()->status,
                'destination_city' => Str::title($order->shipping_city),
                'receiver' => Str::mask($order->shipping_name, '*', 2),
                'shipped_at' => $order->shipped_at,
                'delivered_at' => $order->delivered_at,
                'events' => $events,
            ],
        ]);
    }
}
