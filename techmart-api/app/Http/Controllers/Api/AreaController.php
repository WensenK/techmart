<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\BiteshipService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AreaController extends Controller
{
    /**
     * GET /api/areas?q=kebon jeruk
     * Pencarian kecamatan/kota (+ kode pos) untuk alamat pengiriman, lewat Biteship Maps.
     * Tanpa q: hanya memberi tahu apakah pencarian wilayah tersedia (API key Biteship terisi).
     */
    public function index(Request $request, BiteshipService $biteship): JsonResponse
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'min:3', 'max:60'],
        ], [
            'q.min' => 'Ketik minimal 3 huruf untuk mencari wilayah.',
        ]);

        if (! $biteship->enabled()) {
            return response()->json(['data' => [], 'enabled' => false]);
        }

        $query = trim((string) ($data['q'] ?? ''));

        return response()->json([
            'data' => $query === '' ? [] : $biteship->searchAreas($query),
            'enabled' => true,
        ]);
    }
}
