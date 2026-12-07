import { Head, Link, router, usePage } from '@inertiajs/react';
import { Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { formatRupiah } from '@/lib/format';
import type { Category, PageProps, Paginated, Product } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input, Select } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR, TableWrapper } from '@/components/ui/table';

interface Props extends PageProps {
    products: Paginated<Product>;
    categories: Category[];
    filters: { q: string; category_id: number | null; status: string | null };
}

export default function ProductsIndex() {
    const { products, categories, filters, auth } = usePage<Props>().props;
    const [q, setQ] = useState(filters.q ?? '');
    const [categoryId, setCategoryId] = useState(filters.category_id?.toString() ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    const isAdmin = auth.user?.role === 'admin';

    const applyFilters = (event?: FormEvent) => {
        event?.preventDefault();
        router.get(
            '/products',
            { q, category_id: categoryId || undefined, status: status || undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const destroy = (product: Product) => {
        if (window.confirm(`Hapus produk "${product.name}"?`)) {
            router.delete(`/products/${product.id}`, { preserveScroll: true });
        }
    };

    return (
        <AppLayout title="Produk">
            <Head title="Produk" />

            <PageHeader
                title="Produk"
                description={`${products.total} produk terdaftar.`}
                actions={
                    isAdmin ? (
                        <Link href="/products/create">
                            <Button>
                                <Plus className="h-4 w-4" /> Produk Baru
                            </Button>
                        </Link>
                    ) : undefined
                }
            />

            <Card className="mb-4 p-3">
                <form onSubmit={applyFilters} className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="Cari nama, SKU, atau barcode..."
                            className="pl-9"
                        />
                    </div>
                    <Select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="sm:w-48">
                        <option value="">Semua kategori</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </Select>
                    <Select value={status} onChange={(event) => setStatus(event.target.value)} className="sm:w-40">
                        <option value="">Semua status</option>
                        <option value="active">Aktif</option>
                        <option value="inactive">Nonaktif</option>
                    </Select>
                    <Button type="submit" variant="secondary">
                        Filter
                    </Button>
                </form>
            </Card>

            <Card>
                {products.data.length === 0 ? (
                    <EmptyState icon={Package} title="Produk tidak ditemukan" description="Coba ubah kata kunci atau filter." />
                ) : (
                    <>
                        <TableWrapper>
                            <Table>
                                <THead>
                                    <TR>
                                        <TH>Produk</TH>
                                        <TH>Kategori</TH>
                                        <TH>Harga Jual</TH>
                                        <TH>Stok</TH>
                                        <TH>Status</TH>
                                        {isAdmin && <TH className="text-right">Aksi</TH>}
                                    </TR>
                                </THead>
                                <TBody>
                                    {products.data.map((product) => (
                                        <TR key={product.id}>
                                            <TD>
                                                <div className="flex items-center gap-3">
                                                    {product.image_url ? (
                                                        <img
                                                            src={product.image_url}
                                                            alt={product.name}
                                                            className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                                                            <Package className="h-5 w-5" />
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        <p className="truncate font-medium text-slate-900">{product.name}</p>
                                                        <p className="text-xs text-slate-500">
                                                            {product.sku}
                                                            {product.barcode ? ` · ${product.barcode}` : ''}
                                                        </p>
                                                    </div>
                                                </div>
                                            </TD>
                                            <TD className="text-slate-600">{product.category?.name ?? '-'}</TD>
                                            <TD className="font-medium text-slate-900">{formatRupiah(product.sell_price)}</TD>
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
                                            <TD>
                                                <Badge variant={product.is_active ? 'success' : 'secondary'}>
                                                    {product.is_active ? 'Aktif' : 'Nonaktif'}
                                                </Badge>
                                            </TD>
                                            {isAdmin && (
                                                <TD>
                                                    <div className="flex justify-end gap-1">
                                                        <Link href={`/products/${product.id}/edit`}>
                                                            <Button variant="ghost" size="icon" aria-label="Ubah">
                                                                <Pencil className="h-4 w-4" />
                                                            </Button>
                                                        </Link>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="text-red-600 hover:bg-red-50"
                                                            onClick={() => destroy(product)}
                                                            aria-label="Hapus"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </TD>
                                            )}
                                        </TR>
                                    ))}
                                </TBody>
                            </Table>
                        </TableWrapper>
                        <Pagination paginator={products} />
                    </>
                )}
            </Card>
        </AppLayout>
    );
}
