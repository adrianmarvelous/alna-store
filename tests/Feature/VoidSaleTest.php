<?php

namespace Tests\Feature;

use App\Actions\Sales\CheckoutAction;
use App\Models\Category;
use App\Models\Product;
use App\Models\Sale;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class VoidSaleTest extends TestCase
{
    use RefreshDatabase;

    private function makeSale(User $user): array
    {
        Setting::putMany(Setting::DEFAULTS);

        $product = Product::factory()->create([
            'category_id' => Category::factory()->create()->id,
            'sell_price' => 10000,
            'stock' => 10,
        ]);

        $sale = app(CheckoutAction::class)->execute([
            'idempotency_key' => (string) Str::uuid(),
            'customer_id' => null,
            'payment_method' => 'cash',
            'paid' => 20000,
            'discount' => 0,
            'note' => null,
            'items' => [['product_id' => $product->id, 'qty' => 2, 'discount' => 0]],
        ], $user);

        return [$sale, $product];
    }

    public function test_admin_void_restores_stock(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        [$sale, $product] = $this->makeSale($admin);

        $this->assertSame(8, $product->fresh()->stock);

        $this->actingAs($admin)
            ->post("/sales/{$sale->id}/void", ['reason' => 'Salah input produk'])
            ->assertRedirect();

        $this->assertSame(10, $product->fresh()->stock);
        $this->assertDatabaseHas('sales', ['id' => $sale->id, 'status' => 'void']);
        $this->assertDatabaseHas('stock_movements', [
            'product_id' => $product->id,
            'type' => 'in',
            'qty' => 2,
            'reference_type' => 'sale',
            'reference_id' => $sale->id,
        ]);
    }

    public function test_kasir_cannot_void(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $kasir = User::factory()->create(['role' => 'kasir']);
        [$sale] = $this->makeSale($admin);

        $this->actingAs($kasir)
            ->post("/sales/{$sale->id}/void", ['reason' => 'Coba void'])
            ->assertForbidden();

        $this->assertSame('completed', $sale->fresh()->status);
    }

    public function test_void_requires_reason(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        [$sale] = $this->makeSale($admin);

        $this->actingAs($admin)
            ->from("/sales/{$sale->id}")
            ->post("/sales/{$sale->id}/void", ['reason' => ''])
            ->assertSessionHasErrors('reason');

        $this->assertSame('completed', $sale->fresh()->status);
    }

    public function test_cannot_void_twice(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        [$sale, $product] = $this->makeSale($admin);

        $this->actingAs($admin)->post("/sales/{$sale->id}/void", ['reason' => 'Salah input']);
        $this->actingAs($admin)
            ->from("/sales/{$sale->id}")
            ->post("/sales/{$sale->id}/void", ['reason' => 'Void lagi'])
            ->assertSessionHasErrors('sale');

        $this->assertSame(10, $product->fresh()->stock);
    }
}
