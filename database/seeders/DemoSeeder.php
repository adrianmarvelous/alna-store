<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        Setting::putMany(Setting::DEFAULTS);

        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@alana.test'],
            ['name' => 'Admin Alana', 'password' => 'password', 'role' => 'admin', 'is_active' => true],
        );

        $kasir = User::query()->firstOrCreate(
            ['email' => 'kasir@alana.test'],
            ['name' => 'Kasir Alana', 'password' => 'password', 'role' => 'kasir', 'is_active' => true],
        );

        if (Product::query()->exists()) {
            return;
        }

        $catalog = [
            'Atasan' => [
                ['Blouse Satin Lengan Panjang', 'pcs', 129000, 179000, 24],
                ['Kemeja Linen Oversized', 'pcs', 149000, 199000, 18],
                ['Kaos Katun Basic', 'pcs', 69000, 99000, 40],
                ['Knit Top Rib', 'pcs', 89000, 129000, 22],
                ['Crop Top Rajut', 'pcs', 79000, 115000, 15],
            ],
            'Dress' => [
                ['Dress Midi Floral', 'pcs', 189000, 259000, 12],
                ['Dress Linen Midi', 'pcs', 209000, 279000, 10],
                ['Dress Plisket', 'pcs', 169000, 229000, 14],
                ['Jumpsuit Wide Leg', 'pcs', 219000, 299000, 8],
                ['Dress Maxi Brukat', 'pcs', 259000, 349000, 6],
            ],
            'Bawahan' => [
                ['Rok Plisket Midi', 'pcs', 119000, 169000, 20],
                ['Rok A-Line Denim', 'pcs', 139000, 189000, 16],
                ['Celana Kulot Linen', 'pcs', 149000, 199000, 18],
                ['Celana Ripped Jeans', 'pcs', 179000, 239000, 12],
                ['Rok Span Mini', 'pcs', 99000, 139000, 25],
            ],
            'Outerwear' => [
                ['Cardigan Rajut Long', 'pcs', 159000, 219000, 14],
                ['Blazer Oversize', 'pcs', 229000, 299000, 9],
                ['Jaket Bomber Satin', 'pcs', 199000, 269000, 8],
                ['Outer Kancing Klasik', 'pcs', 179000, 239000, 10],
            ],
            'Hijab' => [
                ['Pashmina Ceruty', 'pcs', 45000, 69000, 60],
                ['Hijab Voal Motif', 'pcs', 39000, 59000, 55],
                ['Bergo Jersey Sport', 'pcs', 55000, 85000, 30],
                ['Hijab Plisket', 'pcs', 49000, 75000, 40],
            ],
            'Aksesoris' => [
                ['Tote Bag Kanvas', 'pcs', 89000, 129000, 20],
                ['Anting Mutiara', 'pcs', 25000, 45000, 35],
                ['Gelang Manik', 'pcs', 19900, 35000, 30],
                ['Topi Bucket', 'pcs', 59000, 89000, 18],
            ],
        ];

        $products = collect();

        foreach ($catalog as $categoryName => $items) {
            $category = Category::query()->create([
                'name' => $categoryName,
                'slug' => Str::slug($categoryName),
            ]);

            foreach ($items as [$name, $unit, $cost, $sell, $stock]) {
                $products->push(Product::query()->create([
                    'category_id' => $category->id,
                    'sku' => 'AC-'.Str::upper(Str::slug(substr($name, 0, 3))).'-'.Str::upper(Str::random(4)),
                    'barcode' => (string) fake()->unique()->numerify('899##########'),
                    'name' => $name,
                    'unit' => $unit,
                    'cost_price' => $cost,
                    'sell_price' => $sell,
                    'stock' => $stock,
                    'min_stock' => 5,
                    'is_active' => true,
                ]));
            }
        }

        $customers = collect([
            ['name' => 'Dinda Pratiwi', 'phone' => '081234567890', 'email' => 'dinda@example.com', 'address' => 'Jl. Kemang Selatan No. 8'],
            ['name' => 'Rizka Amelia', 'phone' => '085712345678', 'email' => 'rizka@example.com', 'address' => 'Jl. Bangka Raya No. 5'],
            ['name' => 'Nadia Kusuma', 'phone' => '081398765432', 'email' => 'nadia@example.com', 'address' => 'Jl. Pela Mampang No. 17'],
        ])->map(fn (array $data) => Customer::query()->create($data));

        $sequences = [];
        $users = [$admin, $kasir];

        foreach (range(1, 28) as $index) {
            $date = now()->subDays(rand(0, 6))->setTime(rand(8, 20), rand(0, 59));
            $sequence = $sequences[$date->format('Ymd')] = ($sequences[$date->format('Ymd')] ?? 0) + 1;

            $chosen = $products->filter(fn (Product $product) => $product->stock >= 2)->random(min(3, $products->count()));

            $subtotal = 0.0;
            $lines = [];

            foreach ($chosen as $product) {
                $qty = rand(1, 3);

                if ($product->stock < $qty) {
                    continue;
                }

                $lineTotal = (float) $product->sell_price * $qty;
                $subtotal += $lineTotal;
                $lines[] = [$product, $qty, $lineTotal];
            }

            if ($lines === []) {
                continue;
            }

            $method = ['cash', 'cash', 'qris', 'debit'][rand(0, 3)];
            $paid = $method === 'cash' ? ceil($subtotal / 5000) * 5000 : $subtotal;

            $sale = Sale::query()->create([
                'invoice_no' => 'INV-'.$date->format('Ymd').'-'.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT),
                'idempotency_key' => (string) Str::uuid(),
                'user_id' => $users[array_rand($users)]->id,
                'customer_id' => $customers->random()->id,
                'subtotal' => $subtotal,
                'discount' => 0,
                'tax' => 0,
                'total' => $subtotal,
                'paid' => $paid,
                'change' => $paid - $subtotal,
                'payment_method' => $method,
                'status' => 'completed',
                'created_at' => $date,
                'updated_at' => $date,
            ]);

            foreach ($lines as [$product, $qty, $lineTotal]) {
                SaleItem::query()->create([
                    'sale_id' => $sale->id,
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'sku' => $product->sku,
                    'price' => $product->sell_price,
                    'qty' => $qty,
                    'discount' => 0,
                    'subtotal' => $lineTotal,
                ]);

                $before = $product->stock;
                $product->decrement('stock', $qty);

                StockMovement::query()->create([
                    'product_id' => $product->id,
                    'user_id' => $sale->user_id,
                    'type' => 'out',
                    'qty' => $qty,
                    'stock_before' => $before,
                    'stock_after' => $before - $qty,
                    'reference_type' => 'sale',
                    'reference_id' => $sale->id,
                    'note' => "Penjualan {$sale->invoice_no}",
                    'created_at' => $date,
                    'updated_at' => $date,
                ]);
            }
        }
    }
}