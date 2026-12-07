import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, ImagePlus, Loader2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import type { Category, PageProps, Product } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, Input, Select } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';

export default function ProductForm() {
    const { product, categories } = usePage<PageProps & { product: Product | null; categories: Category[] }>().props;
    const isEdit = Boolean(product);

    const { data, setData, post, put, processing, errors, progress } = useForm({
        category_id: product?.category_id ?? categories[0]?.id ?? 0,
        sku: product?.sku ?? '',
        barcode: product?.barcode ?? '',
        name: product?.name ?? '',
        unit: product?.unit ?? 'pcs',
        cost_price: product?.cost_price ?? '0',
        sell_price: product?.sell_price ?? '0',
        stock: product?.stock ?? 0,
        min_stock: product?.min_stock ?? 5,
        image: null as File | null,
        is_active: product?.is_active ?? true,
    });

    const [preview, setPreview] = useState<string | null>(product?.image_url ?? null);

    const previewUrl = useMemo(() => {
        if (data.image) return URL.createObjectURL(data.image);
        return preview;
    }, [data.image, preview]);

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (isEdit && product) {
            put(`/products/${product.id}`, { forceFormData: true });
        } else {
            post('/products', { forceFormData: true });
        }
    };

    return (
        <AppLayout title={isEdit ? 'Ubah Produk' : 'Produk Baru'}>
            <Head title={isEdit ? 'Ubah Produk' : 'Produk Baru'} />

            <PageHeader
                title={isEdit ? 'Ubah Produk' : 'Produk Baru'}
                description="Informasi produk, harga, dan stok."
                actions={
                    <Link href="/products">
                        <Button variant="outline">
                            <ArrowLeft className="h-4 w-4" /> Kembali
                        </Button>
                    </Link>
                }
            />

            <form onSubmit={submit} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Detail Produk</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <FormField label="Nama Produk" htmlFor="name" error={errors.name} className="sm:col-span-2">
                            <Input
                                id="name"
                                value={data.name}
                                onChange={(event) => setData('name', event.target.value)}
                                placeholder="Contoh: Dress Midi Floral"
                            />
                        </FormField>

                        <FormField label="Kategori" htmlFor="category_id" error={errors.category_id}>
                            <Select
                                id="category_id"
                                value={data.category_id}
                                onChange={(event) => setData('category_id', Number(event.target.value))}
                            >
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </Select>
                        </FormField>

                        <FormField label="Satuan" htmlFor="unit" error={errors.unit}>
                            <Input
                                id="unit"
                                value={data.unit}
                                onChange={(event) => setData('unit', event.target.value)}
                                placeholder="pcs / kg / botol"
                            />
                        </FormField>

                        <FormField label="SKU" htmlFor="sku" error={errors.sku}>
                            <Input id="sku" value={data.sku} onChange={(event) => setData('sku', event.target.value)} />
                        </FormField>

                        <FormField label="Barcode" htmlFor="barcode" error={errors.barcode} hint="Opsional, boleh dikosongkan.">
                            <Input
                                id="barcode"
                                value={data.barcode ?? ''}
                                onChange={(event) => setData('barcode', event.target.value)}
                            />
                        </FormField>

                        <FormField label="Harga Beli (Rp)" htmlFor="cost_price" error={errors.cost_price}>
                            <Input
                                id="cost_price"
                                type="number"
                                min={0}
                                step="1"
                                value={data.cost_price}
                                onChange={(event) => setData('cost_price', event.target.value)}
                            />
                        </FormField>

                        <FormField label="Harga Jual (Rp)" htmlFor="sell_price" error={errors.sell_price}>
                            <Input
                                id="sell_price"
                                type="number"
                                min={0}
                                step="1"
                                value={data.sell_price}
                                onChange={(event) => setData('sell_price', event.target.value)}
                            />
                        </FormField>

                        <FormField
                            label="Stok Awal"
                            htmlFor="stock"
                            error={errors.stock}
                            hint={isEdit ? 'Stok hanya bisa diubah lewat menu Stok (stock opname).' : 'Stok awal akan tercatat di riwayat stok.'}
                        >
                            <Input
                                id="stock"
                                type="number"
                                min={0}
                                value={data.stock}
                                disabled={isEdit}
                                onChange={(event) => setData('stock', Number(event.target.value))}
                            />
                        </FormField>

                        <FormField label="Stok Minimum" htmlFor="min_stock" error={errors.min_stock}>
                            <Input
                                id="min_stock"
                                type="number"
                                min={0}
                                value={data.min_stock}
                                onChange={(event) => setData('min_stock', Number(event.target.value))}
                            />
                        </FormField>

                        <FormField label="Status" htmlFor="is_active" error={errors.is_active}>
                            <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm">
                                <input
                                    id="is_active"
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                                    checked={data.is_active}
                                    onChange={(event) => setData('is_active', event.target.checked)}
                                />
                                Produk aktif & tampil di kasir
                            </label>
                        </FormField>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Gambar Produk</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
                            {previewUrl ? (
                                <img src={previewUrl} alt="Pratinjau" className="h-full w-full object-cover" />
                            ) : (
                                <div className="flex flex-col items-center gap-1 text-slate-400">
                                    <ImagePlus className="h-8 w-8" />
                                    <span className="text-xs">Belum ada gambar</span>
                                </div>
                            )}
                        </div>
                        <Input
                            type="file"
                            accept="image/*"
                            onChange={(event) => setData('image', event.target.files?.[0] ?? null)}
                        />
                        {errors.image && <p className="text-xs text-red-600">{errors.image}</p>}
                        {progress && (
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                <div className="h-full bg-brand-500 transition-all" style={{ width: `${progress.percentage}%` }} />
                            </div>
                        )}
                        <p className="text-xs text-slate-500">Maksimal 2 MB. Format JPG/PNG.</p>
                        <Badge variant="secondary">Opsional</Badge>
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-2 lg:col-span-3">
                    <Link href="/products">
                        <Button variant="outline" type="button">
                            Batal
                        </Button>
                    </Link>
                    <Button type="submit" disabled={processing}>
                        {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                        {isEdit ? 'Simpan Perubahan' : 'Simpan Produk'}
                    </Button>
                </div>
            </form>
        </AppLayout>
    );
}
