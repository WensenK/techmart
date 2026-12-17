<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $online = app()->isProduction();
        $adminPassword = config('app.admin_password');

        if ($online && strlen($adminPassword) < 12) {
            throw new RuntimeException('Isi ADMIN_PASSWORD (minimal 12 karakter) sebelum menjalankan seeder di server online.');
        }

        User::updateOrCreate(
            ['email' => 'admin@techmart.test'],
            ['name' => 'Admin TechMart', 'phone' => '081200000001', 'password' => $adminPassword, 'role' => 'admin']
        );

        // Akun dengan password umum hanya untuk komputer lokal
        if (! $online) {
            User::updateOrCreate(
                ['email' => 'user@techmart.test'],
                ['name' => 'Pelanggan Demo', 'phone' => '081200000002', 'password' => 'password', 'role' => 'customer']
            );
        }

        $this->call(CatalogSeeder::class);
    }
}
