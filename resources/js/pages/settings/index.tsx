import { Head, useForm, usePage } from '@inertiajs/react';
import { Loader2, Save, Store } from 'lucide-react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import type { PageProps } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, Input, Textarea } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';

interface Props extends PageProps {
    settings: Record<string, string | null>;
}

export default function SettingsIndex() {
    const { settings } = usePage<Props>().props;

    const { data, setData, put, processing, errors } = useForm({
        store_name: settings.store_name ?? '',
        store_address: settings.store_address ?? '',
        store_phone: settings.store_phone ?? '',
        tax_percent: settings.tax_percent ?? '0',
        receipt_footer: settings.receipt_footer ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        put('/settings', { preserveScroll: true });
    };

    return (
        <AppLayout title="Pengaturan">
            <Head title="Pengaturan Toko" />

            <PageHeader title="Pengaturan Toko" description="Informasi ini tampil pada struk dan aplikasi." />

            <form onSubmit={submit} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Identitas Toko</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <FormField label="Nama Toko" htmlFor="store_name" error={errors.store_name} className="sm:col-span-2">
                            <Input
                                id="store_name"
                                value={data.store_name}
                                onChange={(event) => setData('store_name', event.target.value)}
                            />
                        </FormField>
                        <FormField label="Telepon" htmlFor="store_phone" error={errors.store_phone}>
                            <Input
                                id="store_phone"
                                value={data.store_phone}
                                onChange={(event) => setData('store_phone', event.target.value)}
                            />
                        </FormField>
                        <FormField label="Pajak (%)" htmlFor="tax_percent" error={errors.tax_percent} hint="Isi 0 jika tidak memungut pajak.">
                            <Input
                                id="tax_percent"
                                type="number"
                                min={0}
                                max={100}
                                step="0.01"
                                value={data.tax_percent}
                                onChange={(event) => setData('tax_percent', event.target.value)}
                            />
                        </FormField>
                        <FormField label="Alamat" htmlFor="store_address" error={errors.store_address} className="sm:col-span-2">
                            <Textarea
                                id="store_address"
                                rows={2}
                                value={data.store_address}
                                onChange={(event) => setData('store_address', event.target.value)}
                            />
                        </FormField>
                        <FormField
                            label="Footer Struk"
                            htmlFor="receipt_footer"
                            error={errors.receipt_footer}
                            className="sm:col-span-2"
                        >
                            <Input
                                id="receipt_footer"
                                value={data.receipt_footer}
                                onChange={(event) => setData('receipt_footer', event.target.value)}
                            />
                        </FormField>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Pratinjau Struk</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 font-mono text-[11px] text-slate-700">
                            <p className="text-center text-sm font-bold uppercase">{data.store_name || 'Nama Toko'}</p>
                            <p className="text-center">{data.store_address || 'Alamat toko'}</p>
                            {data.store_phone && <p className="text-center">Telp: {data.store_phone}</p>}
                            <div className="my-2 border-t border-dashed border-slate-300" />
                            <p className="flex justify-between">
                                <span>Contoh Item</span>
                                <span>1 x 10.000</span>
                            </p>
                            <div className="my-2 border-t border-dashed border-slate-300" />
                            <p className="flex justify-between font-bold">
                                <span>TOTAL</span>
                                <span>10.000</span>
                            </p>
                            <div className="my-2 border-t border-dashed border-slate-300" />
                            <p className="text-center">{data.receipt_footer || 'Terima kasih'}</p>
                        </div>
                    </CardContent>
                </Card>

                <div className="flex items-center justify-between gap-2 lg:col-span-3">
                    <p className="flex items-center gap-2 text-xs text-slate-500">
                        <Store className="h-4 w-4" /> Perubahan berlaku setelah disimpan.
                    </p>
                    <Button type="submit" disabled={processing}>
                        {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Simpan Pengaturan
                    </Button>
                </div>
            </form>
        </AppLayout>
    );
}
