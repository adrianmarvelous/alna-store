<?php

namespace App\Support;

use App\Models\Sale;

class InvoiceNumber
{
    public static function next(): string
    {
        $prefix = 'INV-'.now()->format('Ymd').'-';

        $last = Sale::query()
            ->where('invoice_no', 'like', $prefix.'%')
            ->orderByDesc('invoice_no')
            ->value('invoice_no');

        $sequence = $last ? ((int) substr($last, -4)) + 1 : 1;

        return $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
    }
}
