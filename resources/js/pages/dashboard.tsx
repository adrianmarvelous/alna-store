import { Head, Link, usePage } from '@inertiajs/react';
import { AlertTriangle, ArrowRight, Package, ReceiptText, ShoppingCart, TrendingUp, Wallet } from 'lucide-react';
import { useEffect } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime, formatRupiah, toNumber } from '@/lib/format';
import type { PageProps, Product, Sale } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

interface DashboardProps extends PageProps {
    summary: { revenue: number; transactions: number; items_sold: number; low_stock: number };
    chart: Array<{ date: string; label: string; total: number; transactions: number }>;
    recentSales: Sale[];
    lowStockProducts: Product[];
}

const statCards = [
    { key: 'revenue', label: 'Omzet Hari Ini', icon: Wallet, format: 'rupiah' as const, className: 'text-brand-700 bg-brand-50' },
    { key: 'transactions', label: 'Transaksi', icon: ReceiptText, format: 'number' as const, className: 'text-sky-700 bg-sky-50' },
    { key: 'items_sold', label: 'Item Terjual', icon: TrendingUp, format: 'number' as const, className: 'text-violet-700 bg-violet-50' },
    { key: 'low_stock', label: 'Stok Menipis', icon: AlertTriangle, format: 'number' as const, className: 'text-amber-700 bg-amber-50' },
];

export default function Dashboard() {
    const { summary, chart, recentSales, lowStockProducts, auth } = usePage<DashboardProps>().props;
    const maxTotal = Math.max(...chart.map((row) => row.total), 1);

    useEffect(() => {
        const handler = () => router.reload();
        window.addEventListener('alana:synced', handler);

        return () => window.removeEventListener('alana:synced', handler);
    }, []);

    return (
        <AppLayout title="Dashboard">
            <Head title="Dashboard" />

            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-xl font-semibold text-slate-900">Selamat datang, {auth.user?.name} 👋</h1>
                    <p className="mt-0.5 text-sm text-slate-500">Ringkasan penjualan hari ini.</p>
                </div>
                <Link href="/pos">
                    <Button>
                        <ShoppingCart className="h-4 w-4" /> Buka Kasir
                    </Button>
                </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((item) => {
                    const Icon = item.icon;
                    const value = summary[item.key as keyof typeof summary];

                    return (
                        <Card key={item.key}>
                            <CardContent className="flex items-center gap-3 py-4">
                                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.className}`}>
                                    <Icon className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                                    <p className="text-lg font-semibold text-slate-900">
                                        {item.format === 'rupiah' ? formatRupiah(value) : toNumber(value)}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
                <Card className="xl:col-span-2">
                    <CardHeader>
                        <CardTitle>Penjualan 7 Hari Terakhir</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex h-56 items-end gap-2">
                            {chart.map((row) => (
                                <div key={row.date} className="flex h-full flex-1 flex-col items-center gap-2">
                                    <div className="flex w-full flex-1 items-end">
                                        <div
                                            className="w-full rounded-t-md bg-brand-500/80 transition-all hover:bg-brand-600"
                                            style={{ height: `${Math.max((row.total / maxTotal) * 100, 2)}%` }}
                                            title={`${row.label}: ${formatRupiah(row.total)}`}
                                        />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-[11px] font-medium text-slate-600">{row.label}</p>
                                        <p className="text-[10px] text-slate-400">{formatRupiah(row.total, false)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                        <CardTitle>Stok Menipis</CardTitle>
                        <Link href="/stock-movements" className="text-xs font-medium text-brand-700 hover:underline">
                            Kelola
                        </Link>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {lowStockProducts.length === 0 && (
                            <p className="py-6 text-center text-sm text-slate-500">Semua stok aman 🎉</p>
                        )}
                        {lowStockProducts.map((product) => (
                            <div key={product.id} className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-slate-800">{product.name}</p>
                                    <p className="text-xs text-slate-500">{product.sku}</p>
                                </div>
                                <Badge variant={product.stock === 0 ? 'danger' : 'warning'}>
                                    {product.stock} {product.unit}
                                </Badge>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>

            <Card className="mt-4">
                <CardHeader className="flex-row items-center justify-between">
                    <CardTitle>Transaksi Terakhir</CardTitle>
                    <Link href="/sales" className="text-xs font-medium text-brand-700 hover:underline">
                        Lihat semua
                    </Link>
                </CardHeader>
                {recentSales.length === 0 ? (
                    <EmptyState title="Belum ada transaksi" description="Transaksi baru akan tampil di sini." icon={Package} />
                ) : (
                    <div className="divide-y divide-slate-100">
                        {recentSales.map((sale) => (
                            <Link
                                key={sale.id}
                                href={`/sales/${sale.id}`}
                                className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-slate-800">{sale.invoice_no}</p>
                                    <p className="text-xs text-slate-500">
                                        {formatDateTime(sale.created_at)} · {sale.user?.name}
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Badge variant={sale.status === 'void' ? 'danger' : 'success'}>
                                        {sale.status === 'void' ? 'Void' : 'Selesai'}
                                    </Badge>
                                    <span className="text-sm font-semibold text-slate-900">{formatRupiah(sale.total)}</span>
                                    <ArrowRight className="h-4 w-4 text-slate-300" />
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </Card>
        </AppLayout>
    );
}
