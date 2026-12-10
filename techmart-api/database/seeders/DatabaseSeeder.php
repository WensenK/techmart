<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@techmart.test'],
            ['name' => 'Admin TechMart', 'phone' => '081200000001', 'password' => 'password', 'role' => 'admin']
        );

        User::updateOrCreate(
            ['email' => 'user@techmart.test'],
            ['name' => 'Budi Santoso', 'phone' => '081200000002', 'password' => 'password', 'role' => 'customer']
        );

        $this->call(CatalogSeeder::class);
    }
}
