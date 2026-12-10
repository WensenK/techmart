<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\MidtransService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class MidtransController extends Controller
{
    /**
     * POST /api/midtrans/notification
     * Endpoint webhook (Payment Notification URL) di dashboard Midtrans.
     */
    public function notification(Request $request, MidtransService $midtrans): JsonResponse
    {
        $payload = $request->all();

        if (! $midtrans->isValidSignature($payload)) {
            Log::warning('Midtrans: signature tidak valid', ['order_id' => $payload['order_id'] ?? null]);

            return response()->json(['message' => 'Invalid signature'], 403);
        }

        $order = Order::where('order_code', $payload['order_id'] ?? '')->first();

        if (! $order) {
            return response()->json(['message' => 'Order not found'], 404);
        }

        // Jangan percaya isi notifikasi mentah-mentah: ambil ulang status dari API Midtrans
        $verified = $midtrans->fetchStatus($order->order_code) ?? $payload;
        $midtrans->applyStatus($order, $verified);

        return response()->json(['message' => 'OK']);
    }
}
