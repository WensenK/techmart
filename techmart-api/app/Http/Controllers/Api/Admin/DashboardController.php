<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $paid = Order::whereIn('status', Order::PAID_STATUSES);

        // Penjualan 7 hari terakhir (dikelompokkan di PHP agar jalan di MySQL maupun SQLite)
        $start = now()->subDays(6)->startOfDay();
        $recentPaid = (clone $paid)->where('paid_at', '>=', $start)->get(['total', 'paid_at']);

        $sales = collect(range(0, 6))->map(function (int $i) use ($start, $recentPaid) {
            $day = $start->copy()->addDays($i);
            $orders = $recentPaid->filter(fn ($o) => $o->paid_at->isSameDay($day));

            return [
                'date' => $day->toDateString(),
                'revenue' => (int) $orders->sum('total'),
                'orders' => $orders->count(),
            ];
        });

        $statusCounts = Order::selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $topProducts = OrderItem::query()
            ->whereHas('order', fn ($q) => $q->whereIn('status', Order::PAID_STATUSES))
            ->selectRaw('product_name, SUM(quantity) as sold, SUM(subtotal) as revenue')
            ->groupBy('product_name')
            ->orderByDesc('sold')
            ->limit(5)
            ->get();

        return response()->json([
            'stats' => [
                'revenue_total' => (int) (clone $paid)->sum('total'),
                'revenue_month' => (int) (clone $paid)->where('paid_at', '>=', now()->startOfMonth())->sum('total'),
                'orders_total' => Order::count(),
                'orders_today' => Order::whereDate('created_at', today())->count(),
                'customers' => User::where('role', 'customer')->count(),
                'products_active' => Product::where('is_active', true)->count(),
                'products_without_image' => Product::whereNull('image_url')->count(),
            ],
            // Jumlah per status untuk badge "perlu tindakan"
            'status_counts' => collect(Order::ALL_STATUSES)
                ->mapWithKeys(fn ($s) => [$s => (int) ($statusCounts[$s] ?? 0)]),
            'sales_7d' => $sales,
            'top_products' => $topProducts,
            'low_stock' => Product::where('is_active', true)
                ->where('stock', '<=', 5)
                ->orderBy('stock')
                ->limit(6)
                ->get(['id', 'name', 'brand', 'stock', 'slug']),
            'recent_orders' => Order::with('user:id,name')
                ->latest('id')
                ->limit(6)
                ->get(['id', 'order_code', 'user_id', 'status', 'total', 'created_at']),
        ]);
    }
}
