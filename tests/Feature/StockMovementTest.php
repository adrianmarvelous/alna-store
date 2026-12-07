<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StockMovementTest extends TestCase
{
    use RefreshDatabase;

    private function makeProduct(int $stock = 10): Product
    {
        return Product::factory()->create([
            'category_id' => Category::factory()->create()->id,
            'stock' => $stock,
        ]);
    }

    public function test_admin_can_add_stock(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = $this->makeProduct(10);

        $this->actingAs($admin)
            ->post('/stock-movements', [
                'product_id' => $product->id,
                'type' => 'in',
                'qty' => 5,
                'note' => 'Kiriman supplier',
            ])
            ->assertRedirect();

        $this->assertSame(15, $product->fresh()->stock);
        $this->assertDatabaseHas('stock_movements', [
            'product_id' => $product->id,
            'type' => 'in',
            'qty' => 5,
            'stock_before' => 10,
            'stock_after' => 15,
        ]);
    }

    public function test_adjustment_sets_absolute_stock(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = $this->makeProduct(10);

        $this->actingAs($admin)
            ->post('/stock-movements', [
                'product_id' => $product->id,
                'type' => 'adjustment',
                'qty' => 3,
                'note' => 'Stock opname',
            ])
            ->assertRedirect();

        $this->assertSame(3, $product->fresh()->stock);
        $this->assertDatabaseHas('stock_movements', ['type' => 'adjustment', 'stock_after' => 3]);
    }

    public function test_stock_cannot_go_negative(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = $this->makeProduct(2);

        $this->actingAs($admin)
            ->from('/stock-movements')
            ->post('/stock-movements', [
                'product_id' => $product->id,
                'type' => 'out',
                'qty' => 5,
                'note' => 'Barang rusak',
            ])
            ->assertSessionHasErrors('qty');

        $this->assertSame(2, $product->fresh()->stock);
    }

    public function test_kasir_cannot_adjust_stock(): void
    {
        $kasir = User::factory()->create(['role' => 'kasir']);
        $product = $this->makeProduct(10);

        $this->actingAs($kasir)
            ->post('/stock-movements', [
                'product_id' => $product->id,
                'type' => 'in',
                'qty' => 5,
                'note' => 'Tanpa izin',
            ])
            ->assertForbidden();

        $this->assertSame(10, $product->fresh()->stock);
    }
}
