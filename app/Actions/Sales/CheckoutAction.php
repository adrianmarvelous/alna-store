<?php

namespace App\Actions\Sales;

use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\User;
use App\Support\InvoiceNumber;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CheckoutAction
{
    public const PACKING_FEE = 1000.00;

    public function execute(array $data, User $user): Sale
    {
        try {
            return retry(
                3,
                fn () => DB::transaction(fn () => $this->handle($data, $user)),
                50,
            );
        } catch (UniqueConstraintViolationException) {
            $existing = Sale::query()->where('idempotency_key', $data['idempotency_key'])->first();

            if ($existing) {
                return $existing->load('items');
            }

            throw ValidationException::withMessages([
                'checkout' => 'Transaksi bentrok dengan transaksi lain. Silakan coba lagi.',
            ]);
        }
    }

    private function handle(array $data, User $user): Sale
    {
        if ($existing = Sale::query()->where('idempotency_key', $data['idempotency_key'])->first()) {
            return $existing->load('items');
        }

        /** @var Collection<int, array<string, mixed>> $items */
        $items = collect($data['items'])->keyBy('product_id');

        $products = Product::query()
            ->whereIn('id', $items->keys())
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        $subtotal = 0.0;
        $lines = [];

        foreach ($items as $productId => $item) {
            $product = $products->get((int) $productId);

            if (! $product || ! $product->is_active) {
                throw ValidationException::withMessages([
                    'items' => 'Produk tidak ditemukan atau sudah tidak aktif.',
                ]);
            }

            $qty = (int) ($item['qty'] ?? 0);

            if ($qty < 1) {
                throw ValidationException::withMessages([
                    'items' => "Jumlah untuk {$product->name} tidak valid.",
                ]);
            }

            if ($product->stock < $qty) {
                throw ValidationException::withMessages([
                    'items' => "Stok {$product->name} tidak cukup (tersisa {$product->stock}).",
                ]);
            }

            $price = (float) $product->sell_price;

            if ($user->isAdmin() && isset($item['price']) && is_numeric($item['price'])) {
                $price = max(0.0, round((float) $item['price'], 2));
            }

            $discount = min(max(0.0, round((float) ($item['discount'] ?? 0), 2)), $price * $qty);
            $lineTotal = round($price * $qty - $discount, 2);
            $subtotal += $lineTotal;

            $lines[] = [
                'product_id' => $product->id,
                'product_name' => $product->name,
                'sku' => $product->sku,
                'price' => $price,
                'qty' => $qty,
                'discount' => $discount,
                'subtotal' => $lineTotal,
            ];
        }

        $subtotal = round($subtotal, 2);
        $discount = min(max(0.0, round((float) ($data['discount'] ?? 0), 2)), $subtotal);
        $taxPercent = (float) Setting::get('tax_percent', 0);
        $tax = round(($subtotal - $discount) * $taxPercent / 100, 2);
        $packingFee = self::PACKING_FEE;
        $shippingFee = max(0.0, round((float) ($data['shipping_fee'] ?? 0), 2));
        $total = round($subtotal - $discount + $tax + $packingFee + $shippingFee, 2);

        $method = $data['payment_method'];
        $paid = round((float) $data['paid'], 2);

        if ($method === 'cash' && $paid < $total) {
            throw ValidationException::withMessages([
                'paid' => 'Jumlah bayar kurang dari total tagihan.',
            ]);
        }

        if ($method !== 'cash') {
            $paid = $total;
        }

        $sale = Sale::create([
            'invoice_no' => InvoiceNumber::next(),
            'idempotency_key' => $data['idempotency_key'],
            'user_id' => $user->id,
            'customer_id' => $data['customer_id'] ?? null,
            'subtotal' => $subtotal,
            'discount' => $discount,
            'tax' => $tax,
            'packing_fee' => $packingFee,
            'shipping_fee' => $shippingFee,
            'total' => $total,
            'paid' => $paid,
            'change' => round($paid - $total, 2),
            'payment_method' => $method,
            'status' => 'completed',
            'note' => $data['note'] ?? null,
        ]);

        foreach ($lines as $line) {
            SaleItem::create(['sale_id' => $sale->id] + $line);

            $product = $products->get($line['product_id']);
            $stockBefore = $product->stock;
            $product->decrement('stock', $line['qty']);

            StockMovement::create([
                'product_id' => $product->id,
                'user_id' => $user->id,
                'type' => 'out',
                'qty' => $line['qty'],
                'stock_before' => $stockBefore,
                'stock_after' => $stockBefore - $line['qty'],
                'reference_type' => 'sale',
                'reference_id' => $sale->id,
                'note' => "Penjualan {$sale->invoice_no}",
            ]);
        }

        return $sale->load('items');
    }
}
