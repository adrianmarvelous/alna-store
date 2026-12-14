import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Ban, Printer } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime, formatRupiah, paymentLabel } from '@/lib/format';
import type { PageProps, Sale } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { FormField, Textarea } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Table, TBody, TD, TH, THead, TR, TableWrapper } from '@/components/ui/table';

export default function SaleShow() {
    const { sale, auth } = usePage<PageProps & { sale: Sale }>().props;
    const isAdmin = auth.user?.role === 'admin';
    const [voidOpen, setVoidOpen] = useState(false);
    const [reason, setReason] = useState('');

    const submitVoid = (event: FormEvent) => {
        event.preventDefault();
        router.post(
            `/sales/${sale.id}/void`,
            { reason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setVoidOpen(false);
                    setReason('');
                },
            },
        );
    };

    return (
        <AppLayout title="Detail Transaksi">
            <Head title={sale.invoice_no} />

            <PageHeader
                title={sale.invoice_no}
                description={formatDateTime(sale.created_at)}
                actions={
                    <>
                        <Link href="/sales">
                            <Button variant="outline">
                                <ArrowLeft className="h-4 w-4" /> Kembali
                            </Button>
                        </Link>
                        <Link href={`/sales/${sale.id}/receipt`}>
                            <Button variant="secondary">
                                <Printer className="h-4 w-4" /> Struk
                            </Button>
                        </Link>
                        {isAdmin && sale.status === 'completed' && (
                            <Button variant="destructive" onClick={() => setVoidOpen(true)}>
                                <Ban className="h-4 w-4" /> Void
                            </Button>
                        )}
                    </>
                }
            />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Item Transaksi</CardTitle>
                    </CardHeader>
                    <TableWrapper>
                        <Table>
                            <THead>
                                <TR>
                                    <TH>Produk</TH>
                                    <TH>Harga</TH>
                                    <TH>Qty</TH>
                                    <TH>Diskon</TH>
                                    <TH className="text-right">Subtotal</TH>
                                </TR>
                            </THead>
                            <TBody>
                                {(sale.items ?? []).map((item) => (
                                    <TR key={item.id}>
                                        <TD>
                                            <p className="font-medium text-slate-900">{item.product_name}</p>
                                            <p className="text-xs text-slate-500">{item.sku}</p>
                                        </TD>
                                        <TD>{formatRupiah(item.price)}</TD>
                                        <TD>{item.qty}</TD>
                                        <TD>{formatRupiah(item.discount)}</TD>
                                        <TD className="text-right font-medium">{formatRupiah(item.subtotal)}</TD>
                                    </TR>
                                ))}
                            </TBody>
                        </Table>
                    </TableWrapper>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Ringkasan</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-slate-500">Status</span>
                            <Badge variant={sale.status === 'void' ? 'danger' : 'success'}>
                                {sale.status === 'void' ? 'Void' : 'Selesai'}
                            </Badge>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Kasir</span>
                            <span className="font-medium text-slate-800">{sale.user?.name ?? '-'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Pelanggan</span>
                            <span className="font-medium text-slate-800">{sale.customer?.name ?? 'Umum'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Metode</span>
                            <span className="font-medium text-slate-800">{paymentLabel(sale.payment_method)}</span>
                        </div>
                        <div className="my-2 border-t border-dashed border-slate-200" />
                        <div className="flex justify-between">
                            <span className="text-slate-500">Subtotal</span>
                            <span>{formatRupiah(sale.subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Diskon</span>
                            <span>-{formatRupiah(sale.discount)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Pajak</span>
                            <span>{formatRupiah(sale.tax)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Biaya Packing</span>
                            <span>{formatRupiah(sale.packing_fee)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Ongkir</span>
                            <span>{formatRupiah(sale.shipping_fee)}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                            <span>Total</span>
                            <span>{formatRupiah(sale.total)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Dibayar</span>
                            <span>{formatRupiah(sale.paid)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Kembalian</span>
                            <span>{formatRupiah(sale.change)}</span>
                        </div>
                        {sale.note && (
                            <div className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">Catatan: {sale.note}</div>
                        )}
                        {sale.status === 'void' && (
                            <div className="rounded-lg bg-red-50 p-2 text-xs text-red-700">
                                Void: {sale.void_reason} ({formatDateTime(sale.voided_at)})
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Dialog
                open={voidOpen}
                onClose={() => setVoidOpen(false)}
                title="Void Transaksi"
                description="Stok akan dikembalikan dan transaksi ditandai batal."
                footer={
                    <>
                        <Button variant="outline" onClick={() => setVoidOpen(false)}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={submitVoid}>
                            Void Transaksi
                        </Button>
                    </>
                }
            >
                <form onSubmit={submitVoid}>
                    <FormField label="Alasan void" htmlFor="reason">
                        <Textarea
                            id="reason"
                            rows={3}
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            placeholder="Contoh: salah input produk"
                        />
                    </FormField>
                    <button type="submit" className="hidden" aria-hidden />
                </form>
            </Dialog>
        </AppLayout>
    );
}
