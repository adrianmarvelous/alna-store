<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Sale;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Setting::putMany(Setting::DEFAULTS);
    }

    private function makeProduct(int $stock = 10, int $price = 10000): Product
    {
        $category = Category::factory()->create();

        return Product::factory()->create([
            'category_id' => $category->id,
            'sell_price' => $price,
            'stock' => $stock,
            'is_active' => true,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Product $product, array $overrides = []): array
    {
        return array_merge([
            'idempotency_key' => (string) Str::uuid(),
            'customer_id' => null,
            'payment_method' => 'cash',
            'paid' => 50000,
            'discount' => 0,
            'shipping_fee' => 0,
            'note' => '',
            'items' => [
                ['product_id' => $product->id, 'qty' => 2, 'discount' => 0],
            ],
        ], $overrides);
    }

    public function test_checkout_creates_sale_and_reduces_stock(): void
    {
        $user = User::factory()->create(['role' => 'kasir']);
        $product = $this->makeProduct();

        $response = $this->actingAs($user)->post('/pos/checkout', $this->payload($product));

        $sale = Sale::query()->firstOrFail();

        $response->assertRedirect(route('sales.receipt', $sale));

        $this->assertDatabaseHas('sales', [
            'id' => $sale->id,
            'status' => 'completed',
            'subtotal' => 20000,
            'packing_fee' => 1000,
            'shipping_fee' => 0,
            'total' => 21000,
            'change' => 29000,
        ]);
        $this->assertDatabaseHas('sale_items', [
            'sale_id' => $sale->id,
            'product_id' => $product->id,
            'qty' => 2,
            'price' => 10000,
        ]);
        $this->assertSame(8, $product->fresh()->stock);
        $this->assertDatabaseHas('stock_movements', [
            'product_id' => $product->id,
            'type' => 'out',
            'qty' => 2,
            'stock_before' => 10,
            'stock_after' => 8,
        ]);
    }

    public function test_checkout_is_idempotent(): void
    {
        $user = User::factory()->create(['role' => 'kasir']);
        $product = $this->makeProduct();
        $payload = $this->payload($product);

        $this->actingAs($user)->post('/pos/checkout', $payload)->assertRedirect();
        $this->actingAs($user)->post('/pos/checkout', $payload)->assertRedirect();

        $this->assertSame(1, Sale::query()->count());
        $this->assertSame(8, $product->fresh()->stock);
    }

    public function test_checkout_rejects_insufficient_stock(): void
    {
        $user = User::factory()->create(['role' => 'kasir']);
        $product = $this->makeProduct(stock: 1);

        $this->actingAs($user)
            ->from('/pos')
            ->post('/pos/checkout', $this->payload($product))
            ->assertSessionHasErrors('items');

        $this->assertDatabaseCount('sales', 0);
        $this->assertSame(1, $product->fresh()->stock);
    }

    public function test_cash_payment_must_cover_total(): void
    {
        $user = User::factory()->create(['role' => 'kasir']);
        $product = $this->makeProduct();

        $this->actingAs($user)
            ->from('/pos')
            ->post('/pos/checkout', $this->payload($product, ['paid' => 1000]))
            ->assertSessionHasErrors('paid');

        $this->assertDatabaseCount('sales', 0);
    }

    public function test_total_is_recalculated_on_server(): void
    {
        $user = User::factory()->create(['role' => 'kasir']);
        $product = $this->makeProduct(price: 10000);

        $payload = $this->payload($product, [
            'items' => [['product_id' => $product->id, 'qty' => 2, 'discount' => 0, 'price' => 1]],
        ]);

        $this->actingAs($user)->post('/pos/checkout', $payload)->assertRedirect();

        $this->assertDatabaseHas('sales', ['subtotal' => 20000, 'total' => 21000]);
    }

    public function test_tax_from_settings_is_applied(): void
    {
        Setting::put('tax_percent', '10');

        $user = User::factory()->create(['role' => 'kasir']);
        $product = $this->makeProduct();

        $this->actingAs($user)->post('/pos/checkout', $this->payload($product))->assertRedirect();

        $this->assertDatabaseHas('sales', ['tax' => 2000, 'total' => 23000]);
    }

    public function test_packing_fee_is_fixed_and_shipping_fee_is_included(): void
    {
        $user = User::factory()->create(['role' => 'kasir']);
        $product = $this->makeProduct();

        $payload = $this->payload($product, [
            'paid' => 100000,
            'packing_fee' => 50000,
            'shipping_fee' => 15000,
        ]);

        $this->actingAs($user)->post('/pos/checkout', $payload)->assertRedirect();

        $this->assertDatabaseHas('sales', [
            'subtotal' => 20000,
            'packing_fee' => 1000,
            'shipping_fee' => 15000,
            'total' => 36000,
            'change' => 64000,
        ]);
    }

    public function test_negative_shipping_fee_is_rejected(): void
    {
        $user = User::factory()->create(['role' => 'kasir']);
        $product = $this->makeProduct();

        $this->actingAs($user)
            ->from('/pos')
            ->post('/pos/checkout', $this->payload($product, ['shipping_fee' => -1000]))
            ->assertSessionHasErrors('shipping_fee');

        $this->assertDatabaseCount('sales', 0);
    }
}
