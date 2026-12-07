<?php

namespace App\Actions\Sales;

use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VoidSaleAction
{
    public function execute(Sale $sale, User $user, string $reason): Sale
    {
        return DB::transaction(function () use ($sale, $user, $reason) {
            $sale = Sale::query()->lockForUpdate()->findOrFail($sale->id);

            if ($sale->status !== 'completed') {
                throw ValidationException::withMessages([
                    'sale' => 'Hanya transaksi berstatus selesai yang bisa dibatalkan.',
                ]);
            }

            foreach ($sale->items()->get() as $item) {
                $product = Product::query()->lockForUpdate()->findOrFail($item->product_id);
                $stockBefore = $product->stock;
                $product->increment('stock', $item->qty);

                StockMovement::create([
                    'product_id' => $product->id,
                    'user_id' => $user->id,
                    'type' => 'in',
                    'qty' => $item->qty,
                    'stock_before' => $stockBefore,
                    'stock_after' => $stockBefore + $item->qty,
                    'reference_type' => 'sale',
                    'reference_id' => $sale->id,
                    'note' => "Void {$sale->invoice_no}",
                ]);
            }

            $sale->update([
                'status' => 'void',
                'void_reason' => $reason,
                'voided_at' => now(),
            ]);

            return $sale;
        });
    }
}
