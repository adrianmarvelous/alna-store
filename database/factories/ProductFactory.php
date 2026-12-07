<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        $cost = fake()->numberBetween(2000, 50000);

        return [
            'category_id' => Category::factory(),
            'sku' => 'SKU-'.Str::upper(Str::random(8)),
            'barcode' => (string) fake()->unique()->numerify('899##########'),
            'name' => Str::title(fake()->words(3, true)),
            'unit' => 'pcs',
            'cost_price' => $cost,
            'sell_price' => (int) round($cost * 1.3),
            'stock' => fake()->numberBetween(0, 120),
            'min_stock' => 5,
            'is_active' => true,
        ];
    }
}
