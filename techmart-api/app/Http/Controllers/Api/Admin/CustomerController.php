<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    /** GET /api/admin/customers?q=&page= */
    public function index(Request $request): JsonResponse
    {
        $customers = User::query()
            ->where('role', 'customer')
            ->when(trim((string) $request->input('q')), function ($q, $term) {
                $q->where(function ($w) use ($term) {
                    $w->where('name', 'like', "%{$term}%")
                        ->orWhere('email', 'like', "%{$term}%")
                        ->orWhere('phone', 'like', "%{$term}%");
                });
            })
            ->withCount('orders')
            ->withSum(['orders as total_spent' => fn ($q) => $q->whereIn('status', Order::PAID_STATUSES)], 'total')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return response()->json($customers);
    }
}
