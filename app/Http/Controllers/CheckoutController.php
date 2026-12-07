<?php

namespace App\Http\Controllers;

use App\Actions\Sales\CheckoutAction;
use App\Http\Requests\CheckoutRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Symfony\Component\HttpFoundation\Response;

class CheckoutController extends Controller
{
    public function __invoke(CheckoutRequest $request, CheckoutAction $action): RedirectResponse|JsonResponse
    {
        $sale = $action->execute($request->validated(), $request->user());

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'sale' => $sale->load('items'),
                'receipt_url' => route('sales.receipt', $sale),
            ], Response::HTTP_CREATED);
        }

        return redirect()
            ->route('sales.receipt', $sale)
            ->with('success', "Transaksi {$sale->invoice_no} berhasil disimpan.");
    }
}
