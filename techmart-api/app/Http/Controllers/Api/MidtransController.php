<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\MidtransService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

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

        $midtransId = (string) ($payload['order_id'] ?? '');
        $order = Order::where('order_code', Str::before($midtransId, '~'))->first();

        if (! $order) {
            return response()->json(['message' => 'Order not found'], 404);
        }

        // Jangan percaya isi notifikasi mentah-mentah: ambil ulang status dari API Midtrans
        $verified = $midtrans->fetchStatus($midtransId) ?? $payload;

        // Transaksi lama yang sudah diganti metodenya hanya berpengaruh kalau ternyata tetap dibayar
        $isCurrent = $midtransId === $order->midtransId();
        $isPaid = in_array($verified['transaction_status'] ?? null, ['settlement', 'capture'], true);

        if (! $isCurrent && ! $isPaid) {
            return response()->json(['message' => 'Ignored']);
        }

        $midtrans->applyStatus($order, $verified);

        return response()->json(['message' => 'OK']);
    }
}
