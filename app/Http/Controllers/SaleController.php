<?php

namespace App\Http\Controllers;

use App\Actions\Sales\VoidSaleAction;
use App\Models\Sale;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = [
            'q' => $request->string('q')->toString(),
            'status' => $request->input('status'),
            'from' => $request->date('from')?->toDateString(),
            'to' => $request->date('to')?->toDateString(),
        ];

        $sales = Sale::query()
            ->with('user:id,name')
            ->withCount('items')
            ->when(! $request->user()->isAdmin(), fn ($query) => $query->where('user_id', $request->user()->id))
            ->when($filters['q'], fn ($query, $q) => $query->where('invoice_no', 'like', "%{$q}%"))
            ->when($filters['status'], fn ($query, $status) => $query->where('status', $status))
            ->when($filters['from'], fn ($query, $from) => $query->whereDate('created_at', '>=', $from))
            ->when($filters['to'], fn ($query, $to) => $query->whereDate('created_at', '<=', $to))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('sales/index', [
            'sales' => $sales,
            'filters' => $filters,
        ]);
    }

    public function show(Request $request, Sale $sale): Response
    {
        $this->authorizeAccess($request, $sale);

        return Inertia::render('sales/show', [
            'sale' => $sale->load(['items', 'user:id,name', 'customer']),
        ]);
    }

    public function receipt(Request $request, Sale $sale): Response
    {
        $this->authorizeAccess($request, $sale);

        return Inertia::render('sales/receipt', [
            'sale' => $sale->load(['items', 'user:id,name', 'customer']),
            'settings' => Setting::values(),
        ]);
    }

    public function void(Request $request, Sale $sale, VoidSaleAction $action): RedirectResponse
    {
        Gate::authorize('void-sale');

        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:255'],
        ]);

        $action->execute($sale, $request->user(), $data['reason']);

        return back()->with('success', "Transaksi {$sale->invoice_no} berhasil di-void.");
    }

    private function authorizeAccess(Request $request, Sale $sale): void
    {
        if (! $request->user()->isAdmin() && $sale->user_id !== $request->user()->id) {
            abort(403, 'Anda tidak berhak melihat transaksi ini.');
        }
    }
}
