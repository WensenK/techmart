<?php

use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\Admin\CustomerController as AdminCustomerController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\AreaController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CheckoutController;
use App\Http\Controllers\Api\MidtransController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ProductImageController;
use App\Http\Controllers\Api\TrackingController;
use App\Http\Middleware\EnsureUserIsAdmin;
use Illuminate\Support\Facades\Route;

/*
| Semua route di file ini otomatis berawalan /api
*/

// ---------- Publik ----------
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/brands', [ProductController::class, 'brands']); // harus sebelum {slug}
Route::get('/products/{slug}', [ProductController::class, 'show']);
Route::get('/images/{name}', [ProductImageController::class, 'show'])->where('name', '[A-Za-z0-9]+\.[a-z]+');

// Lacak paket berdasarkan nomor resi (tanpa login)
Route::get('/tracking/{trackingNumber}', [TrackingController::class, 'show'])->middleware('throttle:30,1');

// Webhook Midtrans (tanpa auth, diverifikasi dengan signature)
Route::post('/midtrans/notification', [MidtransController::class, 'notification']);

// ---------- Butuh login (Bearer token Sanctum) ----------
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/cart', [CartController::class, 'index']);
    Route::post('/cart', [CartController::class, 'store']);
    Route::patch('/cart/{cartItem}', [CartController::class, 'update']);
    Route::delete('/cart/{cartItem}', [CartController::class, 'destroy']);

    // Cari kecamatan/kota untuk alamat pengiriman (Biteship Maps)
    Route::get('/areas', [AreaController::class, 'index'])->middleware('throttle:60,1');

    // Ongkir butuh isi keranjang (berat) + kode pos tujuan
    Route::get('/shipping-options', [CheckoutController::class, 'shippingOptions'])->middleware('throttle:30,1');
    Route::post('/checkout', [CheckoutController::class, 'store']);

    Route::get('/orders', [OrderController::class, 'index']);
    Route::get('/orders/{order}', [OrderController::class, 'show']);
    Route::post('/orders/{order}/check-status', [OrderController::class, 'checkStatus']);
    Route::post('/orders/{order}/change-payment', [OrderController::class, 'changePayment']);
    Route::post('/orders/{order}/complete', [OrderController::class, 'complete']);

    // ---------- Admin (role = admin) ----------
    Route::middleware(EnsureUserIsAdmin::class)->prefix('admin')->group(function () {
        Route::get('/dashboard', AdminDashboardController::class);

        Route::get('/orders', [AdminOrderController::class, 'index']);
        Route::get('/orders/{order}', [AdminOrderController::class, 'show']);
        Route::post('/orders/{order}/process', [AdminOrderController::class, 'process']);
        Route::post('/orders/{order}/ship', [AdminOrderController::class, 'ship']);
        Route::post('/orders/{order}/advance', [AdminOrderController::class, 'advance']);
        Route::post('/orders/{order}/cancel', [AdminOrderController::class, 'cancel']);

        Route::get('/products', [AdminProductController::class, 'index']);
        Route::post('/products', [AdminProductController::class, 'store']);
        Route::get('/products/{product}', [AdminProductController::class, 'show']);
        Route::put('/products/{product}', [AdminProductController::class, 'update']);
        Route::delete('/products/{product}', [AdminProductController::class, 'destroy']);
        Route::post('/products/{product}/image', [AdminProductController::class, 'uploadImage']);
        Route::delete('/products/{product}/image', [AdminProductController::class, 'deleteImage']);

        Route::get('/categories', [AdminCategoryController::class, 'index']);
        Route::post('/categories', [AdminCategoryController::class, 'store']);
        Route::put('/categories/{category}', [AdminCategoryController::class, 'update']);
        Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy']);

        Route::get('/customers', [AdminCustomerController::class, 'index']);
    });
});
