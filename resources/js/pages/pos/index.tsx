import { Head, router, usePage } from '@inertiajs/react';
import type { RequestPayload } from '@inertiajs/core';
import {
    Banknote,
    CreditCard,
    Minus,
    Package,
    Plus,
    QrCode,
    Search,
    ShoppingCart,
    Trash2,
    WifiOff,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import PosLayout from '@/layouts/pos-layout';
import { formatRupiah, paymentLabel } from '@/lib/format';
import { pendingSalesCount, queueSale, syncPendingSales, type CheckoutPayload } from '@/lib/offline/sync';
import { cartItemCount, cartQty, cartSubtotal, useCartStore } from '@/stores/cart';
import { useOnlineStatus } from '@/hooks/use-online-status';
import type { Customer, PageProps, PaymentMethod, Product } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input, Label, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface PosProps extends PageProps {
    products: Product[];
    customers: Customer[];
    taxPercent: number;
    packingFee: number;
}

const methods: Array<{ value: PaymentMethod; label: string; icon: typeof Banknote }> = [
    { value: 'cash', label: 'Tunai', icon: Banknote },
    { value: 'qris', label: 'QRIS', icon: QrCode },
    { value: 'debit', label: 'Debit', icon: CreditCard },
    { value: 'credit', label: 'Kredit', icon: CreditCard },
];

export default function PosIndex() {
    const { products, customers, taxPercent, packingFee } = usePage<PosProps>().props;
    const online = useOnlineStatus();
    const searchRef = useRef<HTMLInputElement>(null);

    const lines = useCartStore((state) => state.lines);
    const add = useCartStore((state) => state.add);
    const increment = useCartStore((state) => state.increment);
    const decrement = useCartStore((state) => state.decrement);
    const setQty = useCartStore((state) => state.setQty);
    const remove = useCartStore((state) => state.remove);
    const clear = useCartStore((state) => state.clear);

    const [query, setQuery] = useState('');
    const [categoryId, setCategoryId] = useState<number | null>(null);
    const [payOpen, setPayOpen] = useState(false);
    const [cartOpen, setCartOpen] = useState(false);
    const [method, setMethod] = useState<PaymentMethod>('cash');
    const [paid, setPaid] = useState('0');
    const [globalDiscount, setGlobalDiscount] = useState('0');
    const [shippingFee, setShippingFee] = useState('0');
    const [note, setNote] = useState('');
    const [customerId, setCustomerId] = useState<string>('');
    const [idempotencyKey, setIdempotencyKey] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [pending, setPending] = useState(0);

    const categories = useMemo(() => {
        const map = new Map<number, string>();
        products.forEach((product) => {
            if (product.category) map.set(product.category.id, product.category.name);
        });

        return Array.from(map, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    }, [products]);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();

        return products.filter((product) => {
            if (categoryId && product.category_id !== categoryId) return false;
            if (!needle) return true;

            return (
                product.name.toLowerCase().includes(needle) ||
                product.sku.toLowerCase().includes(needle) ||
                (product.barcode ?? '').includes(needle)
            );
        });
    }, [products, query, categoryId]);

    const subtotal = cartSubtotal(lines);
    const discountValue = Math.min(Math.max(Number(globalDiscount) || 0, 0), subtotal);
    const taxValue = Math.round(((subtotal - discountValue) * taxPercent) / 100);
    const shippingFeeValue = Math.max(Number(shippingFee) || 0, 0);
    const total = Math.max(subtotal - discountValue + taxValue + packingFee + shippingFeeValue, 0);
    const paidValue = Number(paid) || 0;
    const change = Math.max(paidValue - total, 0);
    const itemCount = cartItemCount(lines);

    useEffect(() => {
        void pendingSalesCount().then(setPending);
    }, []);

    useEffect(() => {
        const refresh = () => {
            void pendingSalesCount().then(setPending);
            router.reload({ only: ['products'] });
        };

        const authError = () => toast.warning('Sesi berakhir. Masuk kembali untuk mengirim transaksi offline.');

        window.addEventListener('alna:synced', refresh);
        window.addEventListener('alna:sync-auth-error', authError);

        return () => {
            window.removeEventListener('alna:synced', refresh);
            window.removeEventListener('alna:sync-auth-error', authError);
        };
    }, []);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'F2') {
                event.preventDefault();
                searchRef.current?.focus();
            }

            if (event.key === 'F4') {
                event.preventDefault();
                openPayment();
            }
        };

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    });

    const openPayment = () => {
        if (lines.length === 0) {
            toast.error('Keranjang masih kosong.');
            return;
        }

        setCartOpen(false);
        setMethod('cash');
        setPaid('0');
        setGlobalDiscount('0');
        setShippingFee('0');
        setNote('');
        setCustomerId('');
        setIdempotencyKey(crypto.randomUUID());
        setPayOpen(true);
    };

    const handleBarcodeSubmit = (event: FormEvent) => {
        event.preventDefault();
        const needle = query.trim().toLowerCase();

        if (!needle) return;

        const match = products.find(
            (product) => product.barcode === needle || product.sku.toLowerCase() === needle,
        );

        if (match) {
            add(match);
            setQuery('');
        }
    };

    const submitPayment = async () => {
        if (method === 'cash' && paidValue < total) {
            toast.error('Jumlah bayar kurang dari total.');
            return;
        }

        const payload: CheckoutPayload = {
            idempotency_key: idempotencyKey,
            customer_id: customerId ? Number(customerId) : null,
            payment_method: method,
            paid: method === 'cash' ? paidValue : total,
            discount: discountValue,
            shipping_fee: shippingFeeValue,
            note: note.trim(),
            items: lines.map((line) => ({
                product_id: line.productId,
                qty: line.qty,
                discount: line.discount,
            })),
        };

        setSubmitting(true);

        if (!navigator.onLine) {
            await queueSale(payload);
            setPending((value) => value + 1);
            clear();
            setPayOpen(false);
            setSubmitting(false);
            toast.success('Offline: transaksi masuk antrian dan akan dikirim otomatis.');
            return;
        }

        router.post('/pos/checkout', payload as unknown as RequestPayload, {
            preserveScroll: true,
            onSuccess: () => {
                clear();
                setPayOpen(false);
            },
            onError: (errors) => {
                toast.error(Object.values(errors)[0] ?? 'Gagal menyimpan transaksi.');
            },
            onFinish: () => setSubmitting(false),
        });
    };

    const cartPanel = (
        <>

                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <div className="flex items-center gap-2">
                            <ShoppingCart className="h-4 w-4 text-brand-600" />
                            <span className="text-sm font-semibold text-slate-900">Keranjang</span>
                            <Badge variant="secondary">{itemCount}</Badge>
                        </div>
                        <div className="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="lg:hidden"
                                onClick={() => setCartOpen(false)}
                                aria-label="Tutup keranjang"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                            {!online && (
                                <Badge variant="warning">
                                    <WifiOff className="h-3 w-3" /> {pending} antre
                                </Badge>
                            )}
                            {online && pending > 0 && (
                                <button
                                    type="button"
                                    onClick={() => void syncPendingSales()}
                                    className="text-xs font-medium text-brand-700 hover:underline"
                                >
                                    Kirim {pending} antrean
                                </button>
                            )}
                            {lines.length > 0 && (
                                <Button variant="ghost" size="icon" onClick={clear} aria-label="Kosongkan keranjang">
                                    <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                            )}
                        </div>
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
                        {lines.length === 0 ? (
                            <EmptyState icon={ShoppingCart} title="Keranjang kosong" description="Pilih produk untuk mulai." />
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {lines.map((line) => (
                                    <li key={line.productId} className="px-4 py-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-slate-900">{line.name}</p>
                                                <p className="text-xs text-slate-500">
                                                    {formatRupiah(line.price)} / {line.unit}
                                                </p>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-slate-400 hover:text-red-600"
                                                onClick={() => remove(line.productId)}
                                                aria-label="Hapus item"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                        <div className="mt-2 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() => decrement(line.productId)}
                                                    aria-label="Kurangi"
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                </Button>
                                                <Input
                                                    className="h-8 w-14 text-center"
                                                    value={line.qty}
                                                    onChange={(event) => setQty(line.productId, Number(event.target.value))}
                                                />
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() => increment(line.productId)}
                                                    aria-label="Tambah"
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                            <span className="text-sm font-semibold text-slate-900">
                                                {formatRupiah(line.price * line.qty - line.discount)}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="space-y-2 border-t border-slate-200 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
                        <div className="flex justify-between text-sm text-slate-600">
                            <span>Subtotal</span>
                            <span className="tabular">{formatRupiah(subtotal)}</span>
                        </div>
                        {taxPercent > 0 && (
                            <div className="flex justify-between text-sm text-slate-500">
                                <span>Pajak ({taxPercent}%)</span>
                                <span className="tabular">{formatRupiah(taxValue)}</span>
                            </div>
                        )}
                        <div className="flex justify-between text-sm text-slate-500">
                            <span>Biaya Packing</span>
                            <span className="tabular">{formatRupiah(packingFee)}</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-dashed border-slate-200 pt-2">
                            <span className="text-sm font-medium text-slate-700">Total</span>
                            <span className="text-lg font-bold text-slate-900 tabular">{formatRupiah(total)}</span>
                        </div>
                        <Button className="h-12 w-full text-base" disabled={lines.length === 0} onClick={openPayment}>
                            <Banknote className="h-5 w-5" /> Bayar (F4)
                        </Button>
                    </div>
                
        </>
    );

    return (
        <PosLayout>
            <Head title="Kasir" />
            <div className="flex h-full min-h-0 flex-col lg:flex-row">
                <section className="flex min-h-0 flex-1 flex-col gap-3 p-3 pb-24 lg:pb-3">
                    <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                ref={searchRef}
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Scan barcode / cari produk (F2)"
                                className="h-11 pl-9"
                            />
                        </div>
                        {query && (
                            <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => setQuery('')} aria-label="Bersihkan">
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </form>

                    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-thin lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 lg:pb-0">
                        <Button
                            size="sm"
                            className="shrink-0"
                            variant={categoryId === null ? 'default' : 'outline'}
                            onClick={() => setCategoryId(null)}
                        >
                            Semua
                        </Button>
                        {categories.map((category) => (
                            <Button
                                key={category.id}
                                size="sm"
                                className="shrink-0"
                                variant={categoryId === category.id ? 'default' : 'outline'}
                                onClick={() => setCategoryId(category.id)}
                            >
                                {category.name}
                            </Button>
                        ))}
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
                        {filtered.length === 0 ? (
                            <EmptyState icon={Package} title="Produk tidak ditemukan" description="Coba kata kunci lain." />
                        ) : (
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                                {filtered.map((product, index) => {
                                    const inCart = cartQty(lines, product.id);
                                    const disabled = product.stock <= 0 || inCart >= product.stock;

                                    return (
                                        <button
                                            key={product.id}
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => add(product)}
                                            style={{ animationDelay: `${Math.min(index, 11) * 22}ms` }}
                                            className={cn(
                                                'animate-slide-up flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition-all duration-200',
                                                disabled
                                                    ? 'opacity-50'
                                                    : 'hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-md active:scale-[0.97]',
                                            )}
                                        >
                                            <div className="flex h-20 items-center justify-center bg-slate-50">
                                                {product.image_url ? (
                                                    <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
                                                ) : (
                                                    <Package className="h-7 w-7 text-slate-300" />
                                                )}
                                            </div>
                                            <div className="flex flex-1 flex-col gap-1 p-2.5">
                                                <p className="line-clamp-2 text-xs font-medium leading-snug text-slate-800">
                                                    {product.name}
                                                </p>
                                                <p className="text-sm font-semibold text-brand-700">
                                                    {formatRupiah(product.sell_price)}
                                                </p>
                                                <div className="flex items-center justify-between text-[11px] text-slate-500">
                                                    <span>
                                                        Stok {product.stock} {product.unit}
                                                    </span>
                                                    {inCart > 0 && <Badge variant="default">{inCart}x</Badge>}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </section>

                {/* Desktop: panel keranjang */}
                <aside className="hidden w-[390px] shrink-0 flex-col border-l border-slate-200 bg-white lg:flex">
                    {cartPanel}
                </aside>

                {/* Mobile: bar ringkas di bawah */}
                <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setCartOpen(true)}
                            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 text-left transition-colors active:bg-slate-100"
                        >
                            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
                                <ShoppingCart className="h-4 w-4" />
                                {itemCount > 0 && (
                                    <span
                                        key={itemCount}
                                        className="animate-pop absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-brand-700 ring-2 ring-brand-600"
                                    >
                                        {itemCount}
                                    </span>
                                )}
                            </span>
                            <span className="min-w-0">
                                <span className="block text-[11px] text-slate-500">
                                    {itemCount > 0 ? `${itemCount} item` : 'Keranjang kosong'}
                                </span>
                                <span className="tabular block truncate text-sm font-semibold text-slate-900">
                                    {formatRupiah(total)}
                                </span>
                            </span>
                        </button>
                        <Button className="h-12 px-5" disabled={lines.length === 0} onClick={openPayment}>
                            <Banknote className="h-4 w-4" /> Bayar
                        </Button>
                    </div>
                </div>

                {/* Mobile: sheet keranjang */}
                <div
                    className={cn('fixed inset-0 z-40 lg:hidden', !cartOpen && 'pointer-events-none')}
                    aria-hidden={!cartOpen}
                >
                    <div
                        onClick={() => setCartOpen(false)}
                        aria-hidden
                        className={cn(
                            'absolute inset-0 bg-slate-900/50 transition-opacity duration-300',
                            cartOpen ? 'opacity-100' : 'opacity-0',
                        )}
                    />
                    <div
                        role="dialog"
                        aria-label="Keranjang"
                        className={cn(
                            'absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-2xl bg-white shadow-2xl transition-transform duration-300 ease-out',
                            cartOpen ? 'translate-y-0' : 'translate-y-full',
                        )}
                    >
                        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-300" />
                        {cartPanel}
                    </div>
                </div>
            </div>

            <Dialog
                open={payOpen}
                onClose={() => setPayOpen(false)}
                title="Pembayaran"
                description={`${itemCount} item · ${formatRupiah(total)}`}
                footer={
                    <>
                        <Button variant="outline" onClick={() => setPayOpen(false)}>
                            Batal
                        </Button>
                        <Button onClick={() => void submitPayment()} disabled={submitting}>
                            {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
                        </Button>
                    </>
                }
            >
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {methods.map((item) => {
                            const Icon = item.icon;

                            return (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => {
                                        setMethod(item.value);
                                        setPaid(item.value === 'cash' ? '0' : String(total));
                                    }}
                                    className={cn(
                                        'flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-xs font-medium transition-colors',
                                        method === item.value
                                            ? 'border-brand-500 bg-brand-50 text-brand-700'
                                            : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                                    )}
                                >
                                    <Icon className="h-4 w-4" />
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        <div>
                            <Label htmlFor="discount">Diskon (Rp)</Label>
                            <Input
                                id="discount"
                                type="number"
                                min={0}
                                value={globalDiscount}
                                onChange={(event) => setGlobalDiscount(event.target.value)}
                            />
                        </div>
                        <div>
                            <Label htmlFor="shipping-fee">Ongkir (Rp)</Label>
                            <Input
                                id="shipping-fee"
                                type="number"
                                min={0}
                                value={shippingFee}
                                onChange={(event) => setShippingFee(event.target.value)}
                            />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                            <Label htmlFor="customer">Pelanggan</Label>
                            <select
                                id="customer"
                                value={customerId}
                                onChange={(event) => setCustomerId(event.target.value)}
                                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                            >
                                <option value="">Umum</option>
                                {customers.map((customer) => (
                                    <option key={customer.id} value={customer.id}>
                                        {customer.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {method === 'cash' && (
                        <div>
                            <Label htmlFor="paid">Uang Diterima (Rp)</Label>
                            <Input
                                id="paid"
                                type="number"
                                min={0}
                                value={paid}
                                onChange={(event) => setPaid(event.target.value)}
                                className="h-12 text-lg font-semibold"
                            />
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                <Button size="sm" variant="outline" onClick={() => setPaid(String(total))}>
                                    Uang Pas
                                </Button>
                                {[20000, 50000, 100000].map((amount) => (
                                    <Button key={amount} size="sm" variant="outline" onClick={() => setPaid(String(amount))}>
                                        {formatRupiah(amount, false)}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
                        <div className="flex justify-between text-slate-600">
                            <span>Subtotal</span>
                            <span>{formatRupiah(subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                            <span>Diskon</span>
                            <span>-{formatRupiah(discountValue)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                            <span>Pajak</span>
                            <span>{formatRupiah(taxValue)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                            <span>Biaya Packing</span>
                            <span>{formatRupiah(packingFee)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                            <span>Ongkir</span>
                            <span>{formatRupiah(shippingFeeValue)}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold text-slate-900">
                            <span>Total</span>
                            <span>{formatRupiah(total)}</span>
                        </div>
                        {method === 'cash' && (
                            <div className="flex justify-between font-medium text-brand-700">
                                <span>Kembalian</span>
                                <span>{formatRupiah(change)}</span>
                            </div>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="note">Catatan</Label>
                        <Textarea
                            id="note"
                            rows={2}
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            placeholder="Opsional"
                        />
                    </div>

                    <p className="text-xs text-slate-500">
                        Metode: {paymentLabel(method)} · {lines.length} jenis produk
                        {!online && ' · akan disimpan offline'}
                    </p>
                </div>
            </Dialog>
        </PosLayout>
    );
}
