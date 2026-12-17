# Deploy TechMart

| Bagian | Layanan | Batas paket gratis |
|---|---|---|
| `techmart-web` | Vercel Hobby | Hanya untuk pemakaian pribadi dan nonkomersial |
| `techmart-api` | Vercel Hobby (container, masih Beta) | Tidur setelah 5 menit sepi, jadi permintaan pertama lebih lambat |
| Database dan foto produk | TiDB Cloud Starter | Cek kuota di halaman harganya |

Pilih region Singapura di TiDB supaya dekat dengan backend, yang regionnya sudah diatur di `techmart-api/vercel.json`. Pembayaran tetap memakai Midtrans sandbox.

## 1. Database: TiDB Cloud

1. Buat akun di https://tidbcloud.com, lalu buat instance **Starter**.
2. Buka **SQL Editor** dan jalankan `CREATE DATABASE techmart;`
3. Klik **Connect**, buat password, lalu catat host, username (lengkap dengan awalannya), dan password.

## 2. Backend: Vercel

Buat `APP_KEY` baru di komputer Anda, lalu salin hasilnya:

```
cd techmart-api
php artisan key:generate --show
```

Di https://vercel.com:

1. Pilih **Add New > Project**, lalu impor repo ini.
2. Isi **Root Directory** dengan `techmart-api` dan **Application Preset** dengan `Container`.
3. Masukkan variabel berikut, lalu klik **Deploy**:

```
APP_NAME=TechMart
APP_ENV=production
APP_DEBUG=false
APP_KEY=
APP_URL=https://NAMA-BACKEND.vercel.app
LOG_CHANNEL=stderr
ADMIN_PASSWORD=

DB_CONNECTION=mysql
DB_HOST=
DB_PORT=4000
DB_DATABASE=techmart
DB_USERNAME=
DB_PASSWORD=
MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt

PRODUCT_IMAGE_STORE=database

MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=false
MIDTRANS_FINISH_URL=https://NAMA-FRONTEND.vercel.app/orders

BITESHIP_API_KEY=
BITESHIP_ORIGIN_POSTAL_CODE=11470
BITESHIP_ORIGIN_CONTACT_NAME="Gudang TechMart"
BITESHIP_ORIGIN_CONTACT_PHONE=081200000000
BITESHIP_ORIGIN_ADDRESS="Jl. Contoh No. 1, Jakarta Barat"
```

`ADMIN_PASSWORD` minimal 12 karakter. Jangan pakai password dari akun lain.

Tabel, katalog, dan akun admin dibuat otomatis saat server pertama kali menyala. Akun `user@techmart.test` tidak dibuat di versi online.

Periksa dengan membuka `https://NAMA-BACKEND.vercel.app/api/products`. Daftar produk harus tampil dalam bentuk JSON.

Foto produk disimpan di database karena file di dalam container hilang setiap server berhenti.

## 3. Frontend: Vercel

1. Pilih **Add New > Project** lagi, lalu impor repo yang sama.
2. Isi **Root Directory** dengan `techmart-web`.
3. Masukkan variabel berikut, lalu klik **Deploy**:

```
NEXT_PUBLIC_API_URL=https://NAMA-BACKEND.vercel.app/api
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=
NEXT_PUBLIC_MIDTRANS_SNAP_URL=https://app.sandbox.midtrans.com/snap/snap.js
```

Kalau nilainya diubah, lakukan deploy ulang supaya terpakai.

## 4. Setelah online

1. Sesuaikan `MIDTRANS_FINISH_URL` di proyek backend dengan alamat frontend yang didapat, lalu deploy ulang backend.
2. Di dashboard Midtrans sandbox, isi Payment Notification URL dengan `https://NAMA-BACKEND.vercel.app/api/midtrans/notification`.
3. Login sebagai `admin@techmart.test`, lalu upload foto produk lewat halaman admin.

`schedule:work` tidak berjalan di paket gratis. Status pembayaran dan pengiriman diperbarui saat pesanan dibuka.
