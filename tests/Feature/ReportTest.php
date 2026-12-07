<?php

namespace Tests\Feature;

use App\Actions\Sales\CheckoutAction;
use App\Models\Category;
use App\Models\Product;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class ReportTest extends TestCase
{
    use RefreshDatabase;

    private function seedSale(User $user): void
    {
        Setting::putMany(Setting::DEFAULTS);

        $product = Product::factory()->create([
            'category_id' => Category::factory()->create()->id,
            'sell_price' => 15000,
            'stock' => 20,
        ]);

        app(CheckoutAction::class)->execute([
            'idempotency_key' => (string) Str::uuid(),
            'customer_id' => null,
            'payment_method' => 'qris',
            'paid' => 30000,
            'discount' => 0,
            'note' => null,
            'items' => [['product_id' => $product->id, 'qty' => 2, 'discount' => 0]],
        ], $user);
    }

    public function test_admin_can_open_reports(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $this->seedSale($admin);

        $this->actingAs($admin)->get('/reports/sales')->assertOk();
        $this->actingAs($admin)->get('/reports/products')->assertOk();
        $this->actingAs($admin)->get('/reports/stock')->assertOk();
    }

    public function test_kasir_cannot_open_reports(): void
    {
        $kasir = User::factory()->create(['role' => 'kasir']);

        $this->actingAs($kasir)->get('/reports/sales')->assertForbidden();
        $this->actingAs($kasir)->get('/reports/stock')->assertForbidden();
    }

    public function test_export_returns_csv(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $this->seedSale($admin);

        foreach (['/reports/sales/export', '/reports/products/export', '/reports/stock/export'] as $url) {
            $response = $this->actingAs($admin)->get($url);

            $response->assertOk();
            $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
        }

        $this->assertStringContainsString(
            'Invoice',
            $this->actingAs($admin)->get('/reports/sales/export')->streamedContent(),
        );
    }
}
