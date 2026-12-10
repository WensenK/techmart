<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Services\MidtransService;
use App\Services\ShippingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CheckoutController extends Controller
{
    public function __construct(private MidtransService $midtrans)
    {
    }

    /**
     * GET /api/shipping-options
     */
    public function shippingOptions(): JsonResponse
    {
        return response()->json(['data' => ShippingService::all()]);
    }

    /**
     * POST /api/checkout
     * Membuat order dari isi keranjang lalu membuat transaksi Snap Midtrans.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'shipping_name' => ['required', 'string', 'max:100'],
            'shipping_phone' => ['required', 'string', 'max:20'],
            'shipping_address' => ['required', 'string', 'max:500'],
            'shipping_city' => ['required', 'string', 'max:100'],
            'shipping_postal_code' => ['required', 'digits:5'],
            'shipping_option' => ['required', Rule::in(ShippingService::codes())],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'shipping_postal_code.digits' => 'Kode pos harus 5 digit.',
        ]);

        $user = $request->user();
        $cartItems = $user->cartItems()->get();

        if ($cartItems->isEmpty()) {
            throw ValidationException::withMessages(['cart' => 'Keranjang belanja masih kosong.']);
        }

        $shipping = ShippingService::find($data['shipping_option']);

        $order = DB::transaction(function () use ($user, $cartItems, $data, $shipping) {
            // Kunci baris produk agar stok tidak bentrok saat checkout bersamaan
            $products = Product::whereIn('id', $cartItems->pluck('product_id'))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotal = 0;
            $lines = [];

            foreach ($cartItems as $cartItem) {
                $product = $products->get($cartItem->product_id);

                if (! $product || ! $product->is_active) {
                    throw ValidationException::withMessages(['cart' => 'Ada produk yang sudah tidak tersedia.']);
                }

                if ($cartItem->quantity > $product->stock) {
                    throw ValidationException::withMessages([
                        'cart' => "Stok {$product->name} tidak mencukupi (tersisa {$product->stock}).",
                    ]);
                }

                $lineTotal = $product->price * $cartItem->quantity;
                $subtotal += $lineTotal;

                $lines[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'product_sku' => $product->sku,
                    'price' => $product->price,
                    'quantity' => $cartItem->quantity,
                    'subtotal' => $lineTotal,
                ];

                $product->decrement('stock', $cartItem->quantity);
            }

            $order = Order::create([
                'user_id' => $user->id,
                'order_code' => 'TM-'.now()->format('ymdHis').'-'.strtoupper(Str::random(4)),
                'status' => Order::STATUS_PENDING,
                'subtotal' => $subtotal,
                'shipping_cost' => $shipping['cost'],
                'total' => $subtotal + $shipping['cost'],
                'shipping_name' => $data['shipping_name'],
                'shipping_phone' => $data['shipping_phone'],
                'shipping_address' => $data['shipping_address'],
                'shipping_city' => $data['shipping_city'],
                'shipping_postal_code' => $data['shipping_postal_code'],
                'courier' => $shipping['courier'],
                'courier_service' => $shipping['service'],
                'notes' => $data['notes'] ?? null,
            ]);

            $order->items()->createMany($lines);
            $order->addTracking('created', 'Pesanan dibuat. Menunggu pembayaran.');

            // Jika Midtrans gagal, exception akan me-rollback seluruh transaksi
            $snap = $this->midtrans->createSnapTransaction($order);
            $order->update([
                'snap_token' => $snap['token'],
                'snap_redirect_url' => $snap['redirect_url'],
            ]);

            $user->cartItems()->delete();

            return $order;
        });

        return response()->json([
            'order' => $order->load('items'),
            'snap_token' => $order->snap_token,
            'redirect_url' => $order->snap_redirect_url,
        ], 201);
    }
}
