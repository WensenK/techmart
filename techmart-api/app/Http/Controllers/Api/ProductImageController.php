<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class ProductImageController extends Controller
{
    /** GET /api/images/{name} : foto produk yang disimpan di database */
    public function show(string $name): Response
    {
        $image = DB::table('product_images')->where('name', $name)->first();

        abort_unless($image, 404);

        // Nama file selalu baru setiap upload, jadi aman disimpan lama oleh browser
        return response($image->data, 200, [
            'Content-Type' => $image->mime,
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
