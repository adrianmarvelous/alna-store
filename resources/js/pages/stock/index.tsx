import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ArrowDownLeft, ArrowUpRight, Boxes, Plus, Settings2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime, formatNumber } from '@/lib/format';
import type { PageProps, Paginated, Product, StockMovement } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField, Input, Select, Textarea } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR, TableWrapper } from '@/components/ui/table';

interface Props extends PageProps {
    movements: Paginated<StockMovement>;
    products: Pick<Product, 'id' | 'name' | 'sku' | 'stock' | 'unit'>[];
    filters: { product_id: number | null; type: string | null; from: string | null; to: string | null };
}

const typeVariant = {
    in: 'success',
    out: 'danger',
    adjustment: 'info',
} as const;

export default function StockIndex() {
    const { movements, products, filters } = usePage<Props>().props;
    const [productId, setProductId] = useState(filters.product_id?.toString() ?? '');
    const [type, setType] = useState(filters.type ?? '');
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');
    const [open, setOpen] = useState(false);

    const form = useForm({
        product_id: '',
        type: 'in',
        qty: 0,
        note: '',
    });

    const selectedProduct = products.find((product) => String(product.id) === form.data.product_id);

    const apply = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            '/stock-movements',
            { product_id: productId || undefined, type: type || undefined, from: from || undefined, to: to || undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const openAdjust = (presetProductId?: number) => {
        form.reset();
        form.clearErrors();
        if (presetProductId) {
            form.setData('product_id', String(presetProductId));
        }
        setOpen(true);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/stock-movements', {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });
    };

    return (
        <AppLayout title="Stok">
            <Head title="Stok" />

            <PageHeader
                title="Pergerakan Stok"
                description="Riwayat stok masuk, keluar, dan penyesuaian."
                actions={
                    <Button onClick={() => openAdjust()}>
                        <Plus className="h-4 w-4" /> Sesuaikan Stok
                    </Button>
                }
            />

            <Card className="mb-4 p-3">
                <form onSubmit={apply} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                    <Select value={productId} onChange={(event) => setProductId(event.target.value)} className="lg:col-span-2">
                        <option value="">Semua produk</option>
                        {products.map((product) => (
                            <option key={product.id} value={product.id}>
                                {product.name} (stok {product.stock})
                            </option>
                        ))}
                    </Select>
                    <Select value={type} onChange={(event) => setType(event.target.value)}>
                        <option value="">Semua tipe</option>
                        <option value="in">Stok Masuk</option>
                        <option value="out">Stok Keluar</option>
                        <option value="adjustment">Penyesuaian</option>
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
                {movements.data.length === 0 ? (
                    <EmptyState icon={Boxes} title="Belum ada pergerakan stok" />
                ) : (
                    <>
                        <TableWrapper>
                            <Table>
                                <THead>
                                    <TR>
                                        <TH>Waktu</TH>
                                        <TH>Produk</TH>
                                        <TH>Tipe</TH>
                                        <TH>Qty</TH>
                                        <TH>Stok</TH>
                                        <TH>Oleh</TH>
                                        <TH>Catatan</TH>
                                    </TR>
                                </THead>
                                <TBody>
                                    {movements.data.map((movement) => (
                                        <TR key={movement.id}>
                                            <TD className="whitespace-nowrap text-slate-600">{formatDateTime(movement.created_at)}</TD>
                                            <TD>
                                                <p className="font-medium text-slate-900">{movement.product?.name ?? '-'}</p>
                                                <p className="text-xs text-slate-500">{movement.product?.sku}</p>
                                            </TD>
                                            <TD>
                                                <Badge variant={typeVariant[movement.type]}>
                                                    {movement.type === 'in' && <ArrowDownLeft className="h-3 w-3" />}
                                                    {movement.type === 'out' && <ArrowUpRight className="h-3 w-3" />}
                                                    {movement.type === 'adjustment' && <Settings2 className="h-3 w-3" />}
                                                    {movement.type_label}
                                                </Badge>
                                            </TD>
                                            <TD className="font-medium">{formatNumber(movement.qty)}</TD>
                                            <TD className="whitespace-nowrap text-slate-600">
                                                {movement.stock_before} → {movement.stock_after}
                                            </TD>
                                            <TD className="text-slate-600">{movement.user?.name ?? '-'}</TD>
                                            <TD className="max-w-[220px] truncate text-slate-500">{movement.note ?? '-'}</TD>
                                        </TR>
                                    ))}
                                </TBody>
                            </Table>
                        </TableWrapper>
                        <Pagination paginator={movements} />
                    </>
                )}
            </Card>

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                title="Sesuaikan Stok"
                description="Catat stok masuk/keluar atau set stok absolut (stock opname)."
                footer={
                    <>
                        <Button variant="outline" onClick={() => setOpen(false)}>
                            Batal
                        </Button>
                        <Button onClick={submit} disabled={form.processing}>
                            Simpan
                        </Button>
                    </>
                }
            >
                <form onSubmit={submit} className="space-y-3">
                    <FormField label="Produk" htmlFor="stock-product" error={form.errors.product_id}>
                        <Select
                            id="stock-product"
                            value={form.data.product_id}
                            onChange={(event) => form.setData('product_id', event.target.value)}
                        >
                            <option value="">Pilih produk</option>
                            {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                    {product.name} — stok {product.stock} {product.unit}
                                </option>
                            ))}
                        </Select>
                    </FormField>

                    <div className="grid grid-cols-2 gap-3">
                        <FormField label="Tipe" htmlFor="stock-type" error={form.errors.type}>
                            <Select
                                id="stock-type"
                                value={form.data.type}
                                onChange={(event) => form.setData('type', event.target.value as 'in' | 'out' | 'adjustment')}
                            >
                                <option value="in">Stok Masuk</option>
                                <option value="out">Stok Keluar</option>
                                <option value="adjustment">Set Stok Akhir</option>
                            </Select>
                        </FormField>
                        <FormField
                            label={form.data.type === 'adjustment' ? 'Stok Akhir' : 'Jumlah'}
                            htmlFor="stock-qty"
                            error={form.errors.qty}
                        >
                            <Input
                                id="stock-qty"
                                type="number"
                                min={0}
                                value={form.data.qty}
                                onChange={(event) => form.setData('qty', Number(event.target.value))}
                            />
                        </FormField>
                    </div>

                    {selectedProduct && (
                        <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                            Stok saat ini: <strong>{selectedProduct.stock} {selectedProduct.unit}</strong>
                            {form.data.type !== 'adjustment' && ` → ${form.data.type === 'in' ? selectedProduct.stock + form.data.qty : selectedProduct.stock - form.data.qty} ${selectedProduct.unit}`}
                            {form.data.type === 'adjustment' && ` → ${form.data.qty} ${selectedProduct.unit}`}
                        </p>
                    )}

                    <FormField label="Catatan / Alasan" htmlFor="stock-note" error={form.errors.note}>
                        <Textarea
                            id="stock-note"
                            rows={2}
                            value={form.data.note}
                            onChange={(event) => form.setData('note', event.target.value)}
                            placeholder="Contoh: kiriman supplier, barang rusak, stock opname"
                        />
                    </FormField>
                    <button type="submit" className="hidden" aria-hidden />
                </form>
            </Dialog>
        </AppLayout>
    );
}
