<?php

namespace App\Http\Controllers;

use App\Actions\Sales\CheckoutAction;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Setting;
use Inertia\Inertia;
use Inertia\Response;

class PosController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('pos/index', [
            'products' => Product::query()
                ->active()
                ->with('category:id,name')
                ->orderBy('name')
                ->get(['id', 'category_id', 'sku', 'barcode', 'name', 'unit', 'sell_price', 'stock', 'image_path', 'is_active']),
            'customers' => Customer::query()->orderBy('name')->get(['id', 'name', 'phone']),
            'taxPercent' => (float) Setting::get('tax_percent', 0),
            'packingFee' => CheckoutAction::PACKING_FEE,
        ]);
    }
}
