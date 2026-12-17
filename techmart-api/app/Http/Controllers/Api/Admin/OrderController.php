<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\MidtransService;
use App\Services\TrackingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function __construct(private TrackingService $tracking)
    {
    }

    /**
     * GET /api/admin/orders?status=&q=&page=
     */
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'status' => ['nullable', Rule::in(Order::ALL_STATUSES)],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        // Sinkronkan dulu pesanan yang sedang dikirim agar status "Diterima" akurat
        Order::where('status', Order::STATUS_SHIPPED)->get()->each(fn ($o) => $this->tracking->sync($o));

        $orders = Order::query()
            ->with('user:id,name,email')
            ->withCount('items')
            ->when($request->input('status'), fn ($q, $status) => $q->where('status', $status))
            ->when(trim((string) $request->input('q')), function ($q, $term) {
                $q->where(function ($w) use ($term) {
                    $w->where('order_code', 'like', "%{$term}%")
                        ->orWhere('shipping_name', 'like', "%{$term}%")
                        ->orWhere('tracking_number', 'like', "%{$term}%");
                });
            })
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return response()->json($orders);
    }

    public function show(Order $order): JsonResponse
    {
        $this->tracking->sync($order, true);

        return response()->json(['data' => $this->detail($order)]);
    }

    /** POST /api/admin/orders/{order}/process: mulai mengemas */
    public function process(Order $order): JsonResponse
    {
        $this->tracking->process($order);

        return response()->json(['data' => $this->detail($order)]);
    }

    /** POST /api/admin/orders/{order}/ship: serahkan ke kurir (Biteship membuat resi; simulator: resi opsional) */
    public function ship(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'tracking_number' => ['nullable', 'string', 'max:50', 'regex:/^[A-Za-z0-9\-]+$/'],
        ], [
            'tracking_number.regex' => 'Nomor resi hanya boleh huruf, angka, dan tanda strip.',
        ]);

        $this->tracking->ship($order, $data['tracking_number'] ?? null);

        return response()->json(['data' => $this->detail($order)]);
    }

    /** POST /api/admin/orders/{order}/advance: majukan simulasi tracking satu langkah */
    public function advance(Order $order): JsonResponse
    {
        $this->tracking->advance($order);

        return response()->json(['data' => $this->detail($order)]);
    }

    /** POST /api/admin/orders/{order}/cancel: batalkan pesanan yang belum dibayar */
    public function cancel(Order $order, MidtransService $midtrans): JsonResponse
    {
        if ($order->status !== Order::STATUS_PENDING) {
            throw ValidationException::withMessages([
                'status' => 'Hanya pesanan yang belum dibayar yang bisa dibatalkan dari sini.',
            ]);
        }

        $midtrans->cancelTransaction($order->midtransId());

        DB::transaction(function () use ($order) {
            $order->update(['status' => Order::STATUS_CANCELLED, 'cancelled_at' => now()]);
            $order->addTracking('cancelled', 'Pesanan dibatalkan oleh admin TechMart.');
            $order->restoreStock();
        });

        return response()->json(['data' => $this->detail($order)]);
    }

    private function detail(Order $order): Order
    {
        // Admin melihat semua event, termasuk event simulator yang masih terjadwal
        return $order->refresh()->load(['items', 'trackings', 'user:id,name,email,phone']);
    }
}
