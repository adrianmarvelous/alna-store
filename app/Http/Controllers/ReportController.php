<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function sales(Request $request): Response
    {
        [$start, $end, $from, $to] = $this->range($request);
        $base = Sale::query()->completed()->whereBetween('created_at', [$start, $end]);

        $transactions = (clone $base)->count();
        $revenue = (float) (clone $base)->sum('total');

        return Inertia::render('reports/sales', [
            'filters' => ['from' => $from, 'to' => $to],
            'summary' => [
                'revenue' => $revenue,
                'transactions' => $transactions,
                'average' => $transactions > 0 ? round($revenue / $transactions, 2) : 0,
                'discount' => (float) (clone $base)->sum('discount'),
                'tax' => (float) (clone $base)->sum('tax'),
                'items_sold' => (int) SaleItem::query()
                    ->whereHas('sale', fn ($query) => $query->completed()->whereBetween('created_at', [$start, $end]))
                    ->sum('qty'),
            ],
            'byPayment' => (clone $base)
                ->selectRaw('payment_method, COUNT(*) as count, SUM(total) as total')
                ->groupBy('payment_method')
                ->orderByDesc('total')
                ->get(),
            'daily' => (clone $base)
                ->selectRaw('DATE(created_at) as date, SUM(total) as total, COUNT(*) as transactions')
                ->groupBy('date')
                ->orderBy('date')
                ->get(),
        ]);
    }

    public function exportSales(Request $request): StreamedResponse
    {
        [$start, $end] = $this->range($request);

        $sales = Sale::query()
            ->completed()
            ->with(['user:id,name'])
            ->withCount('items')
            ->whereBetween('created_at', [$start, $end])
            ->orderBy('created_at')
            ->get();

        return response()->streamDownload(function () use ($sales) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['Invoice', 'Tanggal', 'Kasir', 'Metode Bayar', 'Jumlah Item', 'Subtotal', 'Diskon', 'Pajak', 'Biaya Packing', 'Ongkir', 'Total']);

            foreach ($sales as $sale) {
                fputcsv($handle, [
                    $sale->invoice_no,
                    $sale->created_at->format('Y-m-d H:i'),
                    $sale->user?->name,
                    strtoupper($sale->payment_method),
                    $sale->items_count,
                    $sale->subtotal,
                    $sale->discount,
                    $sale->tax,
                    $sale->packing_fee,
                    $sale->shipping_fee,
                    $sale->total,
                ]);
            }

            fclose($handle);
        }, 'laporan-penjualan-'.$start->format('Ymd').'-'.$end->format('Ymd').'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function products(Request $request): Response
    {
        [$start, $end, $from, $to] = $this->range($request);

        return Inertia::render('reports/products', [
            'filters' => ['from' => $from, 'to' => $to],
            'rows' => $this->productRows($start, $end)->paginate(20)->withQueryString(),
        ]);
    }

    public function exportProducts(Request $request): StreamedResponse
    {
        [$start, $end, $from, $to] = $this->range($request);
        $rows = $this->productRows($start, $end)->get();

        return response()->streamDownload(function () use ($rows) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['Produk', 'Qty Terjual', 'Omzet']);

            foreach ($rows as $row) {
                fputcsv($handle, [$row->product_name, $row->qty, $row->revenue]);
            }

            fclose($handle);
        }, 'laporan-produk-'.$from.'-'.$to.'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function exportStock(): StreamedResponse
    {
        $products = $this->stockQuery();

        return response()->streamDownload(function () use ($products) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['SKU', 'Produk', 'Kategori', 'Stok', 'Satuan', 'HPP', 'Nilai Stok']);

            foreach ($products as $product) {
                fputcsv($handle, [
                    $product->sku,
                    $product->name,
                    $product->category?->name,
                    $product->stock,
                    $product->unit,
                    $product->cost_price,
                    (float) $product->cost_price * $product->stock,
                ]);
            }

            fclose($handle);
        }, 'laporan-stok-'.now()->format('Ymd').'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function stock(): Response
    {
        $products = $this->stockQuery();

        return Inertia::render('reports/stock', [
            'products' => $products,
            'totals' => [
                'items' => $products->count(),
                'stock' => (int) $products->sum('stock'),
                'value' => (float) $products->sum(fn (Product $product) => (float) $product->cost_price * $product->stock),
                'low_stock' => $products->filter(fn (Product $product) => $product->stock <= $product->min_stock)->count(),
            ],
        ]);
    }

    private function productRows(Carbon $start, Carbon $end): Builder
    {
        return SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->where('sales.status', 'completed')
            ->whereBetween('sales.created_at', [$start, $end])
            ->selectRaw('sale_items.product_id, sale_items.product_name, SUM(sale_items.qty) as qty, SUM(sale_items.subtotal) as revenue')
            ->groupBy('sale_items.product_id', 'sale_items.product_name')
            ->orderByDesc('qty');
    }

    private function stockQuery(): Collection
    {
        return Product::query()
            ->with('category:id,name')
            ->orderBy('name')
            ->get(['id', 'category_id', 'name', 'sku', 'unit', 'stock', 'min_stock', 'cost_price', 'is_active']);
    }

    /**
     * @return array{0: Carbon, 1: Carbon, 2: string, 3: string}
     */
    private function range(Request $request): array
    {
        $from = $request->date('from') ?? now();
        $to = $request->date('to') ?? now();

        if ($from->gt($to)) {
            [$from, $to] = [$to, $from];
        }

        return [
            $from->copy()->startOfDay(),
            $to->copy()->endOfDay(),
            $from->toDateString(),
            $to->toDateString(),
        ];
    }
}
