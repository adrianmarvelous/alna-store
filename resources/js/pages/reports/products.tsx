import { Head, router, usePage } from '@inertiajs/react';
import { Download, PackageSearch } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { formatDate, formatNumber, formatRupiah } from '@/lib/format';
import type { PageProps, Paginated } from '@/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR, TableWrapper } from '@/components/ui/table';

interface Row {
    product_id: number;
    product_name: string;
    qty: string;
    revenue: string;
}

interface Props extends PageProps {
    filters: { from: string; to: string };
    rows: Paginated<Row>;
}

export default function ProductsReport() {
    const { filters, rows } = usePage<Props>().props;
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);

    const apply = (event: FormEvent) => {
        event.preventDefault();
        router.get('/reports/products', { from, to }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout title="Laporan Produk">
            <Head title="Laporan Produk Terlaris" />

            <PageHeader
                title="Produk Terlaris"
                description={`${formatDate(filters.from)} – ${formatDate(filters.to)}`}
                actions={
                    <>
                        <a href={`/reports/products/export?from=${from}&to=${to}`}>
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

            <Card className="mb-4 p-3">
                <form onSubmit={apply} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
                    <span className="text-sm text-slate-400">s/d</span>
                    <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
                    <Button type="submit" variant="secondary">
                        Terapkan
                    </Button>
                </form>
            </Card>

            <Card>
                {rows.data.length === 0 ? (
                    <EmptyState icon={PackageSearch} title="Belum ada penjualan pada rentang ini" />
                ) : (
                    <>
                        <TableWrapper>
                            <Table>
                                <THead>
                                    <TR>
                                        <TH className="w-16">#</TH>
                                        <TH>Produk</TH>
                                        <TH>Qty Terjual</TH>
                                        <TH className="text-right">Omzet</TH>
                                    </TR>
                                </THead>
                                <TBody>
                                    {rows.data.map((row, index) => (
                                        <TR key={row.product_id}>
                                            <TD className="text-slate-400">{(rows.from ?? 1) + index}</TD>
                                            <TD className="font-medium text-slate-900">{row.product_name}</TD>
                                            <TD>{formatNumber(row.qty)}</TD>
                                            <TD className="text-right font-semibold text-slate-900">{formatRupiah(row.revenue)}</TD>
                                        </TR>
                                    ))}
                                </TBody>
                            </Table>
                        </TableWrapper>
                        <Pagination paginator={rows} />
                    </>
                )}
            </Card>
        </AppLayout>
    );
}
