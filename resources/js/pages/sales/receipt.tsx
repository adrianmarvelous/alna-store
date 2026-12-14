import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Printer, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, formatRupiah, paymentLabel } from '@/lib/format';
import type { PageProps, Sale } from '@/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ReceiptProps extends PageProps {
    sale: Sale;
    settings: Record<string, string | null>;
}

export default function Receipt() {
    const { sale, settings } = usePage<ReceiptProps>().props;
    const [paper, setPaper] = useState<'58' | '80'>('80');

    return (
        <div className="min-h-screen bg-slate-100 py-6">
            <Head title={`Struk ${sale.invoice_no}`} />

            <div className="no-print mx-auto mb-4 flex w-full max-w-md flex-wrap items-center justify-between gap-2 px-4">
                <div className="flex gap-2">
                    <Link href="/sales">
                        <Button variant="outline" size="sm">
                            <ArrowLeft className="h-4 w-4" /> Riwayat
                        </Button>
                    </Link>
                    <Link href="/pos">
                        <Button variant="ghost" size="sm">
                            <ShoppingCart className="h-4 w-4" /> Kasir
                        </Button>
                    </Link>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setPaper(paper === '80' ? '58' : '80')}>
                        Lebar {paper === '80' ? '58mm' : '80mm'}
                    </Button>
                    <Button size="sm" onClick={() => window.print()}>
                        <Printer className="h-4 w-4" /> Cetak
                    </Button>
                </div>
            </div>

            <div
                id="receipt"
                className={cn(
                    'mx-auto w-full bg-white px-5 py-5 font-mono text-[11px] leading-relaxed text-slate-900 shadow-sm',
                    paper === '58' ? 'receipt-58 max-w-[240px]' : 'max-w-[340px]',
                )}
            >
                <div className="text-center">
                    <p className="text-sm font-bold uppercase">{settings.store_name ?? 'Alna & co'}</p>
                    {settings.store_address && <p className="mt-0.5">{settings.store_address}</p>}
                    {settings.store_phone && <p>Telp: {settings.store_phone}</p>}
                </div>

                <div className="my-2 border-t border-dashed border-slate-400" />

                <div className="space-y-0.5">
                    <div className="flex justify-between">
                        <span>No.</span>
                        <span className="font-semibold">{sale.invoice_no}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Tanggal</span>
                        <span>{formatDateTime(sale.created_at)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Kasir</span>
                        <span>{sale.user?.name ?? '-'}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Pelanggan</span>
                        <span>{sale.customer?.name ?? 'Umum'}</span>
                    </div>
                </div>

                <div className="my-2 border-t border-dashed border-slate-400" />

                <div className="space-y-1.5">
                    {(sale.items ?? []).map((item) => (
                        <div key={item.id}>
                            <p className="font-medium">{item.product_name}</p>
                            <div className="flex justify-between">
                                <span>
                                    {item.qty} x {formatRupiah(item.price, false)}
                                    {Number(item.discount) > 0 && ` - ${formatRupiah(item.discount, false)}`}
                                </span>
                                <span>{formatRupiah(item.subtotal, false)}</span>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="my-2 border-t border-dashed border-slate-400" />

                <div className="space-y-0.5">
                    <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{formatRupiah(sale.subtotal, false)}</span>
                    </div>
                    {Number(sale.discount) > 0 && (
                        <div className="flex justify-between">
                            <span>Diskon</span>
                            <span>-{formatRupiah(sale.discount, false)}</span>
                        </div>
                    )}
                    {Number(sale.tax) > 0 && (
                        <div className="flex justify-between">
                            <span>Pajak</span>
                            <span>{formatRupiah(sale.tax, false)}</span>
                        </div>
                    )}
                    {Number(sale.packing_fee) > 0 && (
                        <div className="flex justify-between">
                            <span>Biaya Packing</span>
                            <span>{formatRupiah(sale.packing_fee, false)}</span>
                        </div>
                    )}
                    {Number(sale.shipping_fee) > 0 && (
                        <div className="flex justify-between">
                            <span>Ongkir</span>
                            <span>{formatRupiah(sale.shipping_fee, false)}</span>
                        </div>
                    )}
                    <div className="flex justify-between border-t border-dashed border-slate-400 pt-1 text-xs font-bold">
                        <span>TOTAL</span>
                        <span>{formatRupiah(sale.total, false)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>{paymentLabel(sale.payment_method)}</span>
                        <span>{formatRupiah(sale.paid, false)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Kembali</span>
                        <span>{formatRupiah(sale.change, false)}</span>
                    </div>
                </div>

                {sale.note && (
                    <>
                        <div className="my-2 border-t border-dashed border-slate-400" />
                        <p>Catatan: {sale.note}</p>
                    </>
                )}

                {sale.status === 'void' && (
                    <p className="mt-2 border border-slate-400 py-1 text-center font-bold uppercase">VOID</p>
                )}

                <div className="my-2 border-t border-dashed border-slate-400" />

                <p className="text-center">{settings.receipt_footer ?? 'Terima kasih'}</p>
                <p className="mt-1 text-center text-[10px] text-slate-500">Powered by Alna &amp; co</p>
            </div>
        </div>
    );
}
