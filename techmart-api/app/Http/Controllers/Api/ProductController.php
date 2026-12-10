<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    /**
     * GET /api/products
     * Query: q, category (slug), brand (bisa banyak, dipisah koma), min_price, max_price,
     *        in_stock (1), featured (1), sort (newest|price_asc|price_desc|name), per_page, page
     */
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', 'max:100'],
            'brand' => ['nullable', 'string', 'max:255'],
            'min_price' => ['nullable', 'integer', 'min:0'],
            'max_price' => ['nullable', 'integer', 'min:0'],
            'sort' => ['nullable', 'in:newest,price_asc,price_desc,name'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:48'],
        ]);

        $query = Product::query()->active()->with('category:id,name,slug');

        if ($q = trim((string) $request->input('q'))) {
            $query->where(function ($w) use ($q) {
                $w->where('name', 'like', "%{$q}%")
                    ->orWhere('brand', 'like', "%{$q}%")
                    ->orWhere('short_description', 'like', "%{$q}%");
            });
        }

        if ($category = $request->input('category')) {
            $query->whereHas('category', fn ($c) => $c->where('slug', $category));
        }

        if ($brand = $request->input('brand')) {
            $brands = array_filter(array_map('trim', explode(',', $brand)));
            $query->whereIn('brand', $brands);
        }

        if ($request->filled('min_price')) {
            $query->where('price', '>=', (int) $request->input('min_price'));
        }

        if ($request->filled('max_price')) {
            $query->where('price', '<=', (int) $request->input('max_price'));
        }

        if ($request->boolean('in_stock')) {
            $query->where('stock', '>', 0);
        }

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        // Produk yang stoknya habis selalu di urutan paling belakang.
        // Dihitung saat query, jadi begitu stok diisi lagi produk otomatis kembali ke posisinya.
        $query->orderByRaw('CASE WHEN stock > 0 THEN 0 ELSE 1 END');

        match ($request->input('sort', 'newest')) {
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            'name' => $query->orderBy('name'),
            default => $query->latest('id'),
        };

        $products = $query->paginate((int) $request->input('per_page', 12))->withQueryString();

        return response()->json($products);
    }

    /**
     * GET /api/products/brands?category=laptop
     * Daftar merek untuk filter.
     */
    public function brands(Request $request): JsonResponse
    {
        $query = Product::query()->active();

        if ($category = $request->input('category')) {
            $query->whereHas('category', fn ($c) => $c->where('slug', $category));
        }

        $brands = $query->select('brand')->distinct()->orderBy('brand')->pluck('brand');

        return response()->json(['data' => $brands]);
    }

    /**
     * GET /api/products/{slug}
     */
    public function show(string $slug): JsonResponse
    {
        $product = Product::query()
            ->active()
            ->with('category:id,name,slug')
            ->where('slug', $slug)
            ->firstOrFail();

        $related = Product::query()
            ->active()
            ->where('category_id', $product->category_id)
            ->whereKeyNot($product->id)
            ->orderByRaw('CASE WHEN stock > 0 THEN 0 ELSE 1 END') // yang ada stok dulu
            ->inRandomOrder()
            ->limit(4)
            ->get();

        return response()->json(['data' => $product, 'related' => $related]);
    }
}
