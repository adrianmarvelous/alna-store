<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterDataTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/products')->assertRedirect('/login');
    }

    public function test_kasir_cannot_mutate_master_data(): void
    {
        $kasir = User::factory()->create(['role' => 'kasir']);
        $category = Category::factory()->create();

        $this->actingAs($kasir)->get('/products/create')->assertForbidden();
        $this->actingAs($kasir)
            ->post('/products', [
                'category_id' => $category->id,
                'sku' => 'SKU-1',
                'name' => 'Produk',
                'unit' => 'pcs',
                'cost_price' => 1000,
                'sell_price' => 2000,
                'stock' => 5,
                'min_stock' => 1,
            ])
            ->assertForbidden();
        $this->actingAs($kasir)->get('/categories')->assertForbidden();
        $this->assertDatabaseCount('products', 0);
    }

    public function test_admin_can_create_product_with_initial_stock_movement(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $category = Category::factory()->create();

        $this->actingAs($admin)
            ->post('/products', [
                'category_id' => $category->id,
                'sku' => 'SKU-1',
                'barcode' => '8990000000001',
                'name' => 'Kopi Sachet',
                'unit' => 'sachet',
                'cost_price' => 1200,
                'sell_price' => 2000,
                'stock' => 25,
                'min_stock' => 5,
                'is_active' => true,
            ])
            ->assertRedirect('/products');

        $product = Product::query()->firstOrFail();

        $this->assertSame(25, $product->stock);
        $this->assertDatabaseHas('stock_movements', [
            'product_id' => $product->id,
            'type' => 'adjustment',
            'stock_before' => 0,
            'stock_after' => 25,
        ]);
    }

    public function test_category_with_products_cannot_be_deleted(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $category = Category::factory()->create();
        Product::factory()->create(['category_id' => $category->id]);

        $this->actingAs($admin)
            ->delete("/categories/{$category->id}")
            ->assertSessionHas('error');

        $this->assertDatabaseHas('categories', ['id' => $category->id]);
    }

    public function test_product_stock_cannot_be_changed_via_update_endpoint(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = Product::factory()->create(['stock' => 7]);
        $original = $product->stock;

        $this->actingAs($admin)
            ->put("/products/{$product->id}", [
                'category_id' => $product->category_id,
                'sku' => $product->sku,
                'name' => 'Nama Baru',
                'unit' => $product->unit,
                'cost_price' => $product->cost_price,
                'sell_price' => $product->sell_price,
                'min_stock' => $product->min_stock,
                'is_active' => true,
            ])
            ->assertRedirect('/products');

        $this->assertSame($original, $product->fresh()->stock);
        $this->assertSame('Nama Baru', $product->fresh()->name);
    }

    public function test_inactive_user_cannot_login(): void
    {
        $user = User::factory()->inactive()->create(['email' => 'nonaktif@example.com']);

        $this->post('/login', ['email' => $user->email, 'password' => 'password'])
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_admin_can_login(): void
    {
        $admin = User::factory()->admin()->create(['email' => 'admin@example.com']);

        $this->post('/login', ['email' => $admin->email, 'password' => 'password'])
            ->assertRedirect('/dashboard');

        $this->assertAuthenticatedAs($admin);
    }
}
