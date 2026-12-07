import { Head, router, usePage } from '@inertiajs/react';
import { AlertTriangle, Boxes, Download, Layers, Wallet } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { formatNumber, formatRupiah } from '@/lib/format';
import type { PageProps, Product } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Table, TBody, TD, TH, THead, TR, TableWrapper } from '@/components/ui/table';

interface Props extends PageProps {
    products: Product[];
    totals: { items: number; stock: number; value: number; low_stock: number };
}

export default function StockReport() {
    const { products, totals } = usePage<Props>().props;

    const cards = [
        { label: 'Jumlah Produk', value: formatNumber(totals.items), icon: Layers },
        { label: 'Total Unit Stok', value: formatNumber(totals.stock), icon: Boxes },
        { label: 'Nilai Inventori (HPP)', value: formatRupiah(totals.value), icon: Wallet },
        { label: 'Stok Menipis', value: formatNumber(totals.low_stock), icon: AlertTriangle },
    ];

    return (
        <AppLayout title="Laporan Stok">
            <Head title="Laporan Stok" />

            <PageHeader
                title="Laporan Stok"
                description="Nilai inventori berdasarkan harga beli."
                actions={
                    <>
                        <a href="/reports/stock/export">
                            <Button variant="secondary">
                                <Download className="h-4 w-4" /> Export CSV
                            </Button>
                        </a>
                        <Button variant="outline" onClick={() => router.get('/reports/sales')}>
                            Laporan Penjualan
                        </Button>
                    </>
                }
            />

            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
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

            <Card>
                <CardHeader>
                    <CardTitle>Daftar Stok</CardTitle>
                </CardHeader>
                <TableWrapper>
                    <Table>
                        <THead>
                            <TR>
                                <TH>Produk</TH>
                                <TH>Kategori</TH>
                                <TH>Stok</TH>
                                <TH>Min</TH>
                                <TH>HPP / Unit</TH>
                                <TH className="text-right">Nilai Stok</TH>
                            </TR>
                        </THead>
                        <TBody>
                            {products.map((product) => {
                                const value = Number(product.cost_price) * product.stock;

                                return (
                                    <TR key={product.id}>
                                        <TD>
                                            <p className="font-medium text-slate-900">{product.name}</p>
                                            <p className="text-xs text-slate-500">{product.sku}</p>
                                        </TD>
                                        <TD className="text-slate-600">{product.category?.name ?? '-'}</TD>
                                        <TD>
                                            <Badge
                                                variant={
                                                    product.stock === 0
                                                        ? 'danger'
                                                        : product.stock <= product.min_stock
                                                          ? 'warning'
                                                          : 'secondary'
                                                }
                                            >
                                                {product.stock} {product.unit}
                                            </Badge>
                                        </TD>
                                        <TD className="text-slate-500">{product.min_stock}</TD>
                                        <TD>{formatRupiah(product.cost_price)}</TD>
                                        <TD className="text-right font-medium">{formatRupiah(value)}</TD>
                                    </TR>
                                );
                            })}
                        </TBody>
                    </Table>
                </TableWrapper>
            </Card>
        </AppLayout>
    );
}
