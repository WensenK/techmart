<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Data contoh katalog. Harga hanya ilustrasi untuk keperluan development.
 */
class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'laptop' => Category::updateOrCreate(['slug' => 'laptop'], [
                'name' => 'Laptop', 'icon' => 'laptop', 'sort_order' => 1,
                'description' => 'Laptop kerja, kuliah, kreator, hingga gaming',
            ]),
            'smartphone' => Category::updateOrCreate(['slug' => 'smartphone'], [
                'name' => 'Smartphone', 'icon' => 'smartphone', 'sort_order' => 2,
                'description' => 'Smartphone Android dan iOS bergaransi resmi',
            ]),
            'aksesoris' => Category::updateOrCreate(['slug' => 'aksesoris'], [
                'name' => 'Aksesoris Komputer', 'icon' => 'keyboard', 'sort_order' => 3,
                'description' => 'Keyboard, mouse, headset, SSD, dan perlengkapan lainnya',
            ]),
        ];

        $products = [
            // ---------- Laptop ----------
            ['laptop', 'ASUS ROG Strix G16', 'ASUS', 24999000, 27499000, 8, 2500, true,
                'Laptop gaming 16" dengan RTX 4060 dan layar 165Hz',
                ['Prosesor' => 'Intel Core i7-13650HX', 'GPU' => 'NVIDIA RTX 4060 8GB', 'RAM' => '16GB DDR5', 'Penyimpanan' => '1TB NVMe SSD', 'Layar' => '16" FHD+ 165Hz', 'OS' => 'Windows 11 Home']],
            ['laptop', 'Lenovo ThinkPad E14 Gen 5', 'Lenovo', 13499000, null, 12, 1500, false,
                'Laptop bisnis tangguh dengan keyboard legendaris ThinkPad',
                ['Prosesor' => 'Intel Core i5-1335U', 'RAM' => '16GB DDR4', 'Penyimpanan' => '512GB SSD', 'Layar' => '14" WUXGA IPS', 'OS' => 'Windows 11 Pro']],
            ['laptop', 'Apple MacBook Air 13 M3', 'Apple', 17999000, 18999000, 10, 1250, true,
                'Ringan, senyap, dan baterai tahan seharian',
                ['Chip' => 'Apple M3 8-core CPU', 'RAM' => '8GB Unified Memory', 'Penyimpanan' => '256GB SSD', 'Layar' => '13.6" Liquid Retina', 'Baterai' => 'Hingga 18 jam']],
            ['laptop', 'Acer Aspire 5 Slim', 'Acer', 8299000, null, 20, 1700, false,
                'Laptop harian terjangkau untuk kuliah dan kerja',
                ['Prosesor' => 'AMD Ryzen 5 7530U', 'RAM' => '8GB DDR4', 'Penyimpanan' => '512GB SSD', 'Layar' => '14" FHD IPS', 'OS' => 'Windows 11 Home']],
            ['laptop', 'HP Victus 15', 'HP', 12999000, 13999000, 6, 2300, false,
                'Gaming entry-level dengan pendingin ganda',
                ['Prosesor' => 'AMD Ryzen 5 7535HS', 'GPU' => 'NVIDIA RTX 2050 4GB', 'RAM' => '8GB DDR5', 'Penyimpanan' => '512GB SSD', 'Layar' => '15.6" FHD 144Hz']],
            ['laptop', 'ASUS Zenbook 14 OLED', 'ASUS', 15499000, null, 9, 1200, true,
                'Layar OLED 3K yang tajam dalam bodi tipis',
                ['Prosesor' => 'Intel Core Ultra 5 125H', 'RAM' => '16GB LPDDR5X', 'Penyimpanan' => '512GB SSD', 'Layar' => '14" 3K OLED 120Hz', 'Bobot' => '1.2 kg']],

            // ---------- Smartphone ----------
            ['smartphone', 'Samsung Galaxy S24', 'Samsung', 12999000, 13999000, 15, 300, true,
                'Flagship ringkas dengan Galaxy AI',
                ['Chipset' => 'Exynos 2400', 'RAM' => '8GB', 'Penyimpanan' => '256GB', 'Layar' => '6.2" Dynamic AMOLED 120Hz', 'Kamera' => '50MP + 12MP + 10MP', 'Baterai' => '4000 mAh']],
            ['smartphone', 'iPhone 15 128GB', 'Apple', 13499000, null, 11, 300, true,
                'Dynamic Island dan kamera utama 48MP',
                ['Chip' => 'A16 Bionic', 'Penyimpanan' => '128GB', 'Layar' => '6.1" Super Retina XDR', 'Kamera' => '48MP + 12MP', 'Konektor' => 'USB-C']],
            ['smartphone', 'Xiaomi Redmi Note 13 Pro', 'Xiaomi', 4299000, 4699000, 30, 300, false,
                'Kamera 200MP di kelas menengah',
                ['Chipset' => 'Snapdragon 7s Gen 2', 'RAM' => '8GB', 'Penyimpanan' => '256GB', 'Layar' => '6.67" AMOLED 120Hz', 'Baterai' => '5100 mAh, 67W']],
            ['smartphone', 'Samsung Galaxy A55 5G', 'Samsung', 6199000, null, 25, 300, false,
                'Desain premium, tahan air IP67',
                ['Chipset' => 'Exynos 1480', 'RAM' => '8GB', 'Penyimpanan' => '256GB', 'Layar' => '6.6" Super AMOLED 120Hz', 'Baterai' => '5000 mAh']],
            ['smartphone', 'POCO X6 Pro 5G', 'Xiaomi', 4999000, 5299000, 18, 300, false,
                'Performa tinggi untuk gaming mobile',
                ['Chipset' => 'Dimensity 8300-Ultra', 'RAM' => '12GB', 'Penyimpanan' => '512GB', 'Layar' => '6.67" AMOLED 120Hz', 'Baterai' => '5000 mAh, 67W']],
            ['smartphone', 'Google Pixel 8a', 'Google', 7999000, null, 0, 300, false,
                'Kamera computational photography khas Pixel',
                ['Chipset' => 'Google Tensor G3', 'RAM' => '8GB', 'Penyimpanan' => '128GB', 'Layar' => '6.1" OLED 120Hz', 'Kamera' => '64MP + 13MP']],

            // ---------- Aksesoris ----------
            ['aksesoris', 'Logitech MX Master 3S', 'Logitech', 1599000, 1799000, 40, 200, true,
                'Mouse produktivitas dengan scroll MagSpeed',
                ['Konektivitas' => 'Bluetooth / Logi Bolt', 'DPI' => '200 - 8000', 'Baterai' => 'Hingga 70 hari', 'Fitur' => 'Klik senyap']],
            ['aksesoris', 'Keychron K2 Pro Mechanical', 'Keychron', 1849000, null, 22, 900, false,
                'Keyboard mekanikal 75% hot-swappable',
                ['Layout' => '75% (84 tombol)', 'Switch' => 'Gateron G Pro Brown', 'Konektivitas' => 'Bluetooth 5.1 / USB-C', 'Backlight' => 'RGB']],
            ['aksesoris', 'Rexus Daxa Air IV Wireless', 'Rexus', 499000, 599000, 50, 150, false,
                'Mouse gaming ringan produk lokal',
                ['Sensor' => 'PAW3395', 'DPI' => 'Hingga 26000', 'Bobot' => '55 gram', 'Konektivitas' => '2.4GHz / Kabel']],
            ['aksesoris', 'Sony WH-1000XM5', 'Sony', 5499000, 5999000, 14, 400, true,
                'Headphone noise cancelling kelas atas',
                ['Tipe' => 'Over-ear wireless', 'ANC' => 'Ya', 'Baterai' => 'Hingga 30 jam', 'Konektivitas' => 'Bluetooth 5.2, multipoint']],
            ['aksesoris', 'Samsung 990 PRO 1TB NVMe', 'Samsung', 1899000, null, 35, 100, false,
                'SSD PCIe 4.0 super cepat untuk upgrade laptop/PC',
                ['Kapasitas' => '1TB', 'Interface' => 'PCIe 4.0 x4 NVMe', 'Baca' => '7450 MB/s', 'Tulis' => '6900 MB/s']],
            ['aksesoris', 'Anker 735 Charger 65W GaN', 'Anker', 799000, 899000, 45, 200, false,
                'Charger 3 port untuk laptop dan smartphone',
                ['Daya' => '65W total', 'Port' => '2x USB-C, 1x USB-A', 'Teknologi' => 'GaNPrime']],
        ];

        foreach ($products as $i => [$cat, $name, $brand, $price, $compare, $stock, $weight, $featured, $short, $specs]) {
            $slug = Str::slug($name);

            Product::updateOrCreate(['slug' => $slug], [
                'category_id' => $categories[$cat]->id,
                'name' => $name,
                'brand' => $brand,
                'sku' => 'TM-'.strtoupper(substr($cat, 0, 3)).'-'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT),
                'short_description' => $short,
                'description' => "{$name} dari {$brand}. {$short}. Produk 100% original dengan garansi resmi distributor Indonesia. "
                    .'Setiap pengiriman dikemas aman dengan bubble wrap dan dapat ditambahkan packing kayu.',
                'price' => $price,
                'compare_price' => $compare,
                'stock' => $stock,
                'weight' => $weight,
                'image_url' => null, // tampil sebagai placeholder wireframe di frontend
                'specs' => $specs,
                'is_featured' => $featured,
                'is_active' => true,
            ]);
        }
    }
}
