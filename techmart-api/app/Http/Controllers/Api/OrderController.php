<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\MidtransService;
use App\Services\TrackingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(
        private MidtransService $midtrans,
        private TrackingService $tracking,
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $orders = $request->user()
            ->orders()
            ->withCount('items')
            ->latest('id')
            ->paginate(10);

        // Perbarui status pesanan yang sedang dikirim (simulator tracking)
        $orders->getCollection()->each(fn (Order $o) => $this->tracking->sync($o));

        return response()->json($orders);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $this->ensureOwner($request, $order);
        $this->tracking->sync($order);

        return response()->json(['data' => $this->detail($order)]);
    }

    /**
     * POST /api/orders/{order}/check-status
     * Sinkronkan status pembayaran dari Midtrans (+ status pengiriman dari Biteship/simulator).
     */
    public function checkStatus(Request $request, Order $order): JsonResponse
    {
        $this->ensureOwner($request, $order);

        if ($order->status === Order::STATUS_PENDING) {
            $status = $this->midtrans->fetchStatus($order->order_code);
            if ($status) {
                $order = $this->midtrans->applyStatus($order, $status);
            }
        }

        $this->tracking->sync($order, true);

        return response()->json(['data' => $this->detail($order)]);
    }

    /**
     * POST /api/orders/{order}/complete
     * Pelanggan mengonfirmasi pesanan sudah diterima.
     */
    public function complete(Request $request, Order $order): JsonResponse
    {
        $this->ensureOwner($request, $order);
        $this->tracking->sync($order);
        $order = $this->tracking->complete($order);

        return response()->json(['data' => $this->detail($order)]);
    }

    private function detail(Order $order): Order
    {
        return $order->refresh()->load(['items', 'visibleTrackings']);
    }

    private function ensureOwner(Request $request, Order $order): void
    {
        abort_if((int) $order->user_id !== (int) $request->user()->id, 404);
    }
}
