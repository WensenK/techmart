<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CartItem;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json($this->cartPayload($request));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:99'],
        ]);

        $product = Product::active()->findOrFail($data['product_id']);
        $qty = $data['quantity'] ?? 1;

        $item = CartItem::firstOrNew([
            'user_id' => $request->user()->id,
            'product_id' => $product->id,
        ]);

        $newQty = ($item->exists ? $item->quantity : 0) + $qty;

        if ($newQty > $product->stock) {
            throw ValidationException::withMessages([
                'quantity' => "Stok {$product->name} tersisa {$product->stock} unit.",
            ]);
        }

        $item->quantity = $newQty;
        $item->save();

        return response()->json($this->cartPayload($request), 201);
    }

    public function update(Request $request, CartItem $cartItem): JsonResponse
    {
        $this->ensureOwner($request, $cartItem);

        $data = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        if ($data['quantity'] > $cartItem->product->stock) {
            throw ValidationException::withMessages([
                'quantity' => "Stok tersisa {$cartItem->product->stock} unit.",
            ]);
        }

        $cartItem->update(['quantity' => $data['quantity']]);

        return response()->json($this->cartPayload($request));
    }

    public function destroy(Request $request, CartItem $cartItem): JsonResponse
    {
        $this->ensureOwner($request, $cartItem);
        $cartItem->delete();

        return response()->json($this->cartPayload($request));
    }

    private function ensureOwner(Request $request, CartItem $cartItem): void
    {
        abort_if((int) $cartItem->user_id !== (int) $request->user()->id, 404);
    }

    private function cartPayload(Request $request): array
    {
        $items = $request->user()
            ->cartItems()
            ->with('product.category:id,name,slug')
            ->latest('id')
            ->get();

        $subtotal = $items->sum(fn ($i) => $i->product->price * $i->quantity);

        return [
            'items' => $items,
            'total_quantity' => $items->sum('quantity'),
            'subtotal' => $subtotal,
        ];
    }
}
