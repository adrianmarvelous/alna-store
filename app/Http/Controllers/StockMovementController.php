<?php

namespace App\Http\Controllers;

use App\Actions\Stock\AdjustStockAction;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StockMovementController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = [
            'product_id' => $request->integer('product_id') ?: null,
            'type' => $request->input('type'),
            'from' => $request->date('from')?->toDateString(),
            'to' => $request->date('to')?->toDateString(),
        ];

        return Inertia::render('stock/index', [
            'movements' => StockMovement::query()
                ->with(['product:id,name,sku,unit,stock', 'user:id,name'])
                ->when($filters['product_id'], fn ($query, $id) => $query->where('product_id', $id))
                ->when($filters['type'], fn ($query, $type) => $query->where('type', $type))
                ->when($filters['from'], fn ($query, $from) => $query->whereDate('created_at', '>=', $from))
                ->when($filters['to'], fn ($query, $to) => $query->whereDate('created_at', '<=', $to))
                ->latest()
                ->paginate(20)
                ->withQueryString(),
            'products' => Product::query()->orderBy('name')->get(['id', 'name', 'sku', 'stock', 'unit']),
            'filters' => $filters,
        ]);
    }

    public function store(Request $request, AdjustStockAction $action): RedirectResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'type' => ['required', Rule::in(['in', 'out', 'adjustment'])],
            'qty' => ['required', 'integer', 'min:0'],
            'note' => ['required', 'string', 'min:3', 'max:255'],
        ]);

        $product = Product::findOrFail($data['product_id']);
        $action->execute($product, $request->user(), $data['type'], (int) $data['qty'], $data['note']);

        return back()->with('success', 'Pergerakan stok berhasil dicatat.');
    }
}
