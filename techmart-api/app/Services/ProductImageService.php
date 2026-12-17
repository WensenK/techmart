<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Foto produk disimpan di disk server (lokal) atau di database (hosting yang disknya terhapus saat restart).
 * Diatur lewat PRODUCT_IMAGE_STORE.
 */
class ProductImageService
{
    private const DB_PREFIX = 'database/';

    /** @return array{image_path: string, image_url: string}|null null jika gagal disimpan */
    public function store(UploadedFile $file): ?array
    {
        if (config('filesystems.product_images') !== 'database') {
            $path = $file->store('products', 'public');

            return $path ? ['image_path' => $path, 'image_url' => Storage::disk('public')->url($path)] : null;
        }

        $name = $file->hashName();

        DB::table('product_images')->insert([
            'name' => $name,
            'mime' => $file->getMimeType(),
            'data' => $file->getContent(),
        ]);

        return [
            'image_path' => self::DB_PREFIX.$name,
            'image_url' => rtrim(config('app.url'), '/').'/api/images/'.$name,
        ];
    }

    public function delete(?string $path): void
    {
        if (! $path) {
            return;
        }

        if (str_starts_with($path, self::DB_PREFIX)) {
            DB::table('product_images')->where('name', substr($path, strlen(self::DB_PREFIX)))->delete();
        } else {
            Storage::disk('public')->delete($path);
        }
    }
}
