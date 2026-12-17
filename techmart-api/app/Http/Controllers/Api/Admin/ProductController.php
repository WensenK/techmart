<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Services\ProductImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProductController extends Controller
{
    public function __construct(private readonly ProductImageService $images) {}

    /**
     * GET /api/admin/products?q=&category_id=&status=active|inactive|low_stock|no_image&page=
     * Berbeda dengan katalog publik: produk nonaktif ikut tampil.
     */
    public function index(Request $request): JsonResponse
    {
        $products = Product::query()
            ->with('category:id,name,slug')
            ->when(trim((string) $request->input('q')), function ($q, $term) {
                $q->where(function ($w) use ($term) {
                    $w->where('name', 'like', "%{$term}%")
                        ->orWhere('sku', 'like', "%{$term}%")
                        ->orWhere('brand', 'like', "%{$term}%");
                });
            })
            ->when($request->input('category_id'), fn ($q, $id) => $q->where('category_id', $id))
            ->when($request->input('status'), function ($q, $status) {
                match ($status) {
                    'active' => $q->where('is_active', true),
                    'inactive' => $q->where('is_active', false),
                    'low_stock' => $q->where('stock', '<=', 5),
                    'no_image' => $q->whereNull('image_url'),
                    default => null,
                };
            })
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return response()->json($products);
    }

    public function show(Product $product): JsonResponse
    {
        return response()->json(['data' => $product->load('category:id,name,slug')]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['slug'] = $this->uniqueSlug($data['name']);

        $product = Product::create($data);

        return response()->json(['data' => $product->load('category:id,name,slug')], 201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $data = $this->validated($request, $product);

        if ($data['name'] !== $product->name) {
            $data['slug'] = $this->uniqueSlug($data['name'], $product->id);
        }

        $product->update($data);

        return response()->json(['data' => $product->load('category:id,name,slug')]);
    }

    public function destroy(Product $product): JsonResponse
    {
        $this->images->delete($product->image_path);

        // Riwayat pesanan tetap aman: order_items menyimpan snapshot nama & harga
        $product->delete();

        return response()->json(['message' => 'Produk dihapus.']);
    }

    /** POST /api/admin/products/{product}/image (multipart, field "image") */
    public function uploadImage(Request $request, Product $product): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'image.max' => 'Ukuran gambar maksimal 2 MB.',
            'image.mimes' => 'Format gambar harus JPG, PNG, atau WEBP.',
        ]);

        $image = $this->images->store($request->file('image'));

        if (! $image) {
            throw ValidationException::withMessages(['image' => 'Foto gagal disimpan. Silakan coba lagi.']);
        }

        // Foto lama dihapus setelah yang baru pasti tersimpan
        $oldPath = $product->image_path;
        $product->update($image);
        $this->images->delete($oldPath);

        return response()->json(['data' => $product]);
    }

    /** DELETE /api/admin/products/{product}/image */
    public function deleteImage(Product $product): JsonResponse
    {
        $this->images->delete($product->image_path);

        $product->update(['image_path' => null, 'image_url' => null]);

        return response()->json(['data' => $product]);
    }

    private function validated(Request $request, ?Product $product = null): array
    {
        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'brand' => ['required', 'string', 'max:100'],
            'sku' => ['required', 'string', 'max:100', Rule::unique('products', 'sku')->ignore($product?->id)],
            'short_description' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'price' => ['required', 'integer', 'min:1000'],
            'compare_price' => ['nullable', 'integer', 'gt:price'],
            'stock' => ['required', 'integer', 'min:0'],
            'weight' => ['required', 'integer', 'min:1'],
            'specs' => ['nullable', 'array'],
            'specs.*' => ['nullable', 'string', 'max:255'],
            'is_featured' => ['boolean'],
            'is_active' => ['boolean'],
        ], [
            'sku.unique' => 'SKU sudah dipakai produk lain.',
            'compare_price.gt' => 'Harga coret harus lebih besar dari harga jual.',
            'price.min' => 'Harga minimal Rp1.000.',
        ]);

        // Buang baris spesifikasi yang kosong
        $data['specs'] = collect($data['specs'] ?? [])
            ->filter(fn ($v, $k) => trim((string) $k) !== '' && trim((string) $v) !== '')
            ->all();

        return $data;
    }

    private function uniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'produk';
        $slug = $base;
        $i = 2;

        while (Product::where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
