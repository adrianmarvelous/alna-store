<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use Carbon\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $startOfToday = now()->startOfDay();

        $todaySales = Sale::query()->completed()->where('created_at', '>=', $startOfToday);

        $summary = [
            'revenue' => (float) (clone $todaySales)->sum('total'),
            'transactions' => (clone $todaySales)->count(),
            'items_sold' => (int) SaleItem::query()
                ->whereHas('sale', fn ($query) => $query->completed()->where('created_at', '>=', $startOfToday))
                ->sum('qty'),
            'low_stock' => Product::query()->active()->lowStock()->count(),
        ];

        $from = now()->subDays(6)->startOfDay();

        $daily = Sale::query()
            ->completed()
            ->where('created_at', '>=', $from)
            ->selectRaw('DATE(created_at) as date, SUM(total) as total, COUNT(*) as transactions')
            ->groupBy('date')
            ->orderBy('date')
            ->get()
            ->keyBy('date');

        $chart = collect(range(0, 6))->map(function (int $offset) use ($from, $daily) {
            $date = Carbon::parse($from)->addDays($offset)->toDateString();
            $row = $daily->get($date);

            return [
                'date' => $date,
                'label' => Carbon::parse($date)->translatedFormat('D'),
                'total' => (float) ($row->total ?? 0),
                'transactions' => (int) ($row->transactions ?? 0),
            ];
        });

        return Inertia::render('dashboard', [
            'summary' => $summary,
            'chart' => $chart,
            'recentSales' => Sale::query()
                ->with('user:id,name')
                ->latest()
                ->limit(6)
                ->get(['id', 'invoice_no', 'user_id', 'total', 'status', 'payment_method', 'created_at']),
            'lowStockProducts' => Product::query()
                ->active()
                ->lowStock()
                ->orderBy('stock')
                ->limit(6)
                ->get(['id', 'name', 'sku', 'stock', 'min_stock', 'unit']),
        ]);
    }
}
