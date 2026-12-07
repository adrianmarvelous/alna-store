import { Head, Link, router, usePage } from '@inertiajs/react';
import { CalendarRange, Download, ReceiptText, TrendingUp, Wallet } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { formatDate, formatNumber, formatRupiah, paymentLabel, todayInputValue } from '@/lib/format';
import type { PageProps } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';

interface Props extends PageProps {
    filters: { from: string; to: string };
    summary: {
        revenue: number;
        transactions: number;
        average: number;
        discount: number;
        tax: number;
        items_sold: number;
    };
    byPayment: Array<{ payment_method: string; count: number; total: string }>;
    daily: Array<{ date: string; total: string; transactions: number }>;
}

export default function SalesReport() {
    const { filters, summary, byPayment, daily } = usePage<Props>().props;
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    const maxTotal = Math.max(...daily.map((row) => Number(row.total)), 1);

    const apply = (event?: FormEvent) => {
        event?.preventDefault();
        router.get('/reports/sales', { from, to }, { preserveState: true, replace: true });
    };

    const cards = [
        { label: 'Omzet', value: formatRupiah(summary.revenue), icon: Wallet },
        { label: 'Transaksi', value: formatNumber(summary.transactions), icon: ReceiptText },
        { label: 'Rata-rata / Transaksi', value: formatRupiah(summary.average), icon: TrendingUp },
        { label: 'Item Terjual', value: formatNumber(summary.items_sold), icon: CalendarRange },
    ];

    return (
        <AppLayout title="Laporan Penjualan">
            <Head title="Laporan Penjualan" />

            <PageHeader
                title="Laporan Penjualan"
                description={`${formatDate(filters.from)} – ${formatDate(filters.to)}`}
                actions={
                    <a href={`/reports/sales/export?from=${from}&to=${to}`}>
                        <Button variant="secondary">
                            <Download className="h-4 w-4" /> Export CSV
                        </Button>
                    </a>
                }
            />

            <Card className="mb-4 p-3">
                <form onSubmit={apply} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input type="date" value={from} max={todayInputValue()} onChange={(event) => setFrom(event.target.value)} />
                    <span className="text-sm text-slate-400">s/d</span>
                    <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
                    <Button type="submit" variant="secondary">
                        Terapkan
                    </Button>
                </form>
            </Card>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <Card key={card.label}>
                            <CardContent className="flex items-center gap-3 py-4">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                                    <Icon className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500">{card.label}</p>
                                    <p className="text-base font-semibold text-slate-900">{card.value}</p>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
                <Card className="xl:col-span-2">
                    <CardHeader>
                        <CardTitle>Penjualan Harian</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {daily.length === 0 ? (
                            <EmptyState title="Tidak ada data pada rentang ini" />
                        ) : (
                            <div className="space-y-2">
                                {daily.map((row) => (
                                    <div key={row.date} className="flex items-center gap-3">
                                        <span className="w-24 shrink-0 text-xs text-slate-500">{formatDate(row.date)}</span>
                                        <div className="h-6 flex-1 overflow-hidden rounded bg-slate-100">
                                            <div
                                                className="h-full rounded bg-brand-500"
                                                style={{ width: `${Math.max((Number(row.total) / maxTotal) * 100, 2)}%` }}
                                            />
                                        </div>
                                        <span className="w-28 shrink-0 text-right text-xs font-medium text-slate-700">
                                            {formatRupiah(row.total)}
                                        </span>
                                        <Badge variant="secondary">{row.transactions} trx</Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Metode Pembayaran</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {byPayment.length === 0 && <p className="py-6 text-center text-sm text-slate-500">Belum ada data</p>}
                        {byPayment.map((row) => (
                            <div key={row.payment_method} className="flex items-center justify-between gap-2">
                                <span className="text-sm text-slate-600">{paymentLabel(row.payment_method)}</span>
                                <div className="text-right">
                                    <p className="text-sm font-semibold text-slate-900">{formatRupiah(row.total)}</p>
                                    <p className="text-xs text-slate-500">{row.count} transaksi</p>
                                </div>
                            </div>
                        ))}
                        <div className="border-t border-slate-100 pt-2 text-xs text-slate-500">
                            <div className="flex justify-between">
                                <span>Total diskon</span>
                                <span>{formatRupiah(summary.discount)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Total pajak</span>
                                <span>{formatRupiah(summary.tax)}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <Link href="/reports/products" className="rounded-lg border border-slate-200 bg-white px-3 py-2 hover:bg-slate-50">
                    Lihat laporan produk terlaris →
                </Link>
                <Link href="/reports/stock" className="rounded-lg border border-slate-200 bg-white px-3 py-2 hover:bg-slate-50">
                    Lihat laporan stok →
                </Link>
            </div>
        </AppLayout>
    );
}
