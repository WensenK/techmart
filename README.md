# TechMart

Toko online laptop, smartphone, dan aksesoris komputer.

- `techmart-api`: backend Laravel 12 dan MySQL
- `techmart-web`: frontend Next.js 16 dan Tailwind CSS 4

Pembayaran memakai Midtrans Snap (sandbox). Ongkir dan tracking memakai Biteship (mode testing).

## Kebutuhan

- PHP 8.2 atau lebih baru
- Composer
- Node.js 20.9 atau lebih baru
- MySQL, bisa lewat XAMPP

## Instalasi

### 1. Backend

Nyalakan MySQL, lalu buat database kosong bernama `techmart`.

```
cd techmart-api
composer install
copy .env.example .env
```

Di macOS atau Linux, ganti `copy` dengan `cp`.

Buka `.env`, sesuaikan `DB_PORT` dan `DB_PASSWORD` dengan MySQL di komputer Anda, lalu isi API key (lihat bagian [API key](#api-key)). Setelah itu jalankan:

```
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

Backend berjalan di http://127.0.0.1:8000.

### 2. Frontend

Buka terminal baru.

```
cd techmart-web
npm install
copy .env.local.example .env.local
```

Isi `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` di `.env.local`, lalu jalankan:

```
npm run dev
```

Buka http://localhost:3000.

## API key

| Layanan | Ambil di | Jika kosong |
|---|---|---|
| Midtrans sandbox | dashboard.sandbox.midtrans.com | Checkout tidak bisa dipakai |
| Biteship testing | dashboard.biteship.com, aktifkan Mode Testing | Ongkir memakai tarif tetap dan tracking memakai simulator |

Client key Midtrans diisi di `.env` dan `.env.local`.

## Akun demo

| Peran | Email | Password |
|---|---|---|
| Admin | admin@techmart.test | password |
| Pelanggan | user@techmart.test | password |

Halaman admin ada di http://localhost:3000/admin.

## Hosting

Langkah deploy gratis ke Vercel, Render, dan TiDB Cloud ada di [DEPLOY.md](DEPLOY.md).

## Perintah tambahan

Di folder `techmart-api`:

```
php artisan db:seed --class=DemoOrderSeeder
php artisan schedule:work
```

Perintah pertama menambah pesanan contoh. Perintah kedua memperbarui status pembayaran dan pengiriman setiap menit.

Foto produk tidak disertakan di repo. Upload lewat halaman admin.
