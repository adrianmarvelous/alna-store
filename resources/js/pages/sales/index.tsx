import { Head, Link, router, usePage } from '@inertiajs/react';
import { Eye, Printer, ReceiptText, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime, formatRupiah, paymentLabel } from '@/lib/format';
import type { PageProps, Paginated, Sale } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input, Select } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR, TableWrapper } from '@/components/ui/table';

interface Props extends PageProps {
    sales: Paginated<Sale>;
    filters: { q: string; status: string | null; from: string | null; to: string | null };
}

export default function SalesIndex() {
    const { sales, filters } = usePage<Props>().props;
    const [q, setQ] = useState(filters.q ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');

    const apply = (event?: FormEvent) => {
        event?.preventDefault();
        router.get(
            '/sales',
            { q, status: status || undefined, from: from || undefined, to: to || undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <AppLayout title="Transaksi">
            <Head title="Transaksi" />

            <PageHeader title="Transaksi" description={`${sales.total} transaksi.`} />

            <Card className="mb-4 p-3">
                <form onSubmit={apply} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="relative lg:col-span-2">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="Cari nomor invoice..."
                            className="pl-9"
                        />
                    </div>
                    <Select value={status} onChange={(event) => setStatus(event.target.value)}>
                        <option value="">Semua status</option>
                        <option value="completed">Selesai</option>
                        <option value="void">Void</option>
                    </Select>
                    <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
                    <div className="flex gap-2">
                        <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
                        <Button type="submit" variant="secondary">
                            Filter
                        </Button>
                    </div>
                </form>
            </Card>

            <Card>
                {sales.data.length === 0 ? (
                    <EmptyState icon={ReceiptText} title="Belum ada transaksi" description="Transaksi kasir akan muncul di sini." />
                ) : (
                    <>
                        <TableWrapper>
                            <Table>
                                <THead>
                                    <TR>
                                        <TH>Invoice</TH>
                                        <TH>Tanggal</TH>
                                        <TH>Kasir</TH>
                                        <TH>Metode</TH>
                                        <TH>Item</TH>
                                        <TH>Total</TH>
                                        <TH>Status</TH>
                                        <TH className="text-right">Aksi</TH>
                                    </TR>
                                </THead>
                                <TBody>
                                    {sales.data.map((sale) => (
                                        <TR key={sale.id}>
                                            <TD className="font-medium text-slate-900">{sale.invoice_no}</TD>
                                            <TD className="whitespace-nowrap text-slate-600">{formatDateTime(sale.created_at)}</TD>
                                            <TD className="text-slate-600">{sale.user?.name ?? '-'}</TD>
                                            <TD>{paymentLabel(sale.payment_method)}</TD>
                                            <TD>{sale.items_count ?? 0}</TD>
                                            <TD className="font-semibold text-slate-900">{formatRupiah(sale.total)}</TD>
                                            <TD>
                                                <Badge variant={sale.status === 'void' ? 'danger' : 'success'}>
                                                    {sale.status === 'void' ? 'Void' : 'Selesai'}
                                                </Badge>
                                            </TD>
                                            <TD>
                                                <div className="flex justify-end gap-1">
                                                    <Link href={`/sales/${sale.id}`}>
                                                        <Button variant="ghost" size="icon" aria-label="Detail">
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </Link>
                                                    <Link href={`/sales/${sale.id}/receipt`}>
                                                        <Button variant="ghost" size="icon" aria-label="Struk">
                                                            <Printer className="h-4 w-4" />
                                                        </Button>
                                                    </Link>
                                                </div>
                                            </TD>
                                        </TR>
                                    ))}
                                </TBody>
                            </Table>
                        </TableWrapper>
                        <Pagination paginator={sales} />
                    </>
                )}
            </Card>
        </AppLayout>
    );
}
