<?php

namespace App\Actions\Stock;

use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdjustStockAction
{
    /**
     * @param  string  $type  in | out | adjustment (adjustment = set absolute stock)
     */
    public function execute(Product $product, User $user, string $type, int $qty, ?string $note = null): StockMovement
    {
        return DB::transaction(function () use ($product, $user, $type, $qty, $note) {
            $product = Product::query()->lockForUpdate()->findOrFail($product->id);
            $before = $product->stock;

            $after = match ($type) {
                'in' => $before + $qty,
                'out' => $before - $qty,
                'adjustment' => $qty,
                default => throw ValidationException::withMessages(['type' => 'Tipe pergerakan stok tidak valid.']),
            };

            if ($after < 0) {
                throw ValidationException::withMessages([
                    'qty' => "Stok tidak boleh minus (stok saat ini {$before}).",
                ]);
            }

            $product->update(['stock' => $after]);

            return StockMovement::create([
                'product_id' => $product->id,
                'user_id' => $user->id,
                'type' => $type,
                'qty' => $type === 'adjustment' ? abs($after - $before) : $qty,
                'stock_before' => $before,
                'stock_after' => $after,
                'note' => $note,
            ]);
        });
    }
}
