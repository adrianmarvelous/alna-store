import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import type { Customer, PageProps, Paginated } from '@/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField, Input, Textarea } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR, TableWrapper } from '@/components/ui/table';

interface Props extends PageProps {
    customers: Paginated<Customer>;
    filters: { q: string };
}

const emptyForm = { name: '', phone: '', email: '', address: '' };

export default function CustomersIndex() {
    const { customers, filters } = usePage<Props>().props;
    const [q, setQ] = useState(filters.q ?? '');
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Customer | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm(emptyForm);

    const openCreate = () => {
        setEditing(null);
        reset();
        clearErrors();
        setOpen(true);
    };

    const openEdit = (customer: Customer) => {
        setEditing(customer);
        setData({
            name: customer.name,
            phone: customer.phone ?? '',
            email: customer.email ?? '',
            address: customer.address ?? '',
        });
        clearErrors();
        setOpen(true);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                reset();
            },
        };

        if (editing) {
            put(`/customers/${editing.id}`, options);
        } else {
            post('/customers', options);
        }
    };

    const destroy = (customer: Customer) => {
        if (window.confirm(`Hapus pelanggan "${customer.name}"?`)) {
            router.delete(`/customers/${customer.id}`, { preserveScroll: true });
        }
    };

    const search = (event: FormEvent) => {
        event.preventDefault();
        router.get('/customers', { q }, { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <AppLayout title="Pelanggan">
            <Head title="Pelanggan" />

            <PageHeader
                title="Pelanggan"
                description="Data pelanggan untuk transaksi."
                actions={
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Pelanggan Baru
                    </Button>
                }
            />

            <Card className="mb-4 p-3">
                <form onSubmit={search} className="flex gap-2">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="Cari nama atau nomor telepon..."
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="secondary">
                        Cari
                    </Button>
                </form>
            </Card>

            <Card>
                {customers.data.length === 0 ? (
                    <EmptyState icon={Users} title="Belum ada pelanggan" description="Tambahkan pelanggan pertama Anda." />
                ) : (
                    <>
                        <TableWrapper>
                            <Table>
                                <THead>
                                    <TR>
                                        <TH>Nama</TH>
                                        <TH>Telepon</TH>
                                        <TH>Email</TH>
                                        <TH>Transaksi</TH>
                                        <TH className="text-right">Aksi</TH>
                                    </TR>
                                </THead>
                                <TBody>
                                    {customers.data.map((customer) => (
                                        <TR key={customer.id}>
                                            <TD>
                                                <p className="font-medium text-slate-900">{customer.name}</p>
                                                <p className="text-xs text-slate-500">{customer.address ?? '-'}</p>
                                            </TD>
                                            <TD>{customer.phone ?? '-'}</TD>
                                            <TD className="text-slate-500">{customer.email ?? '-'}</TD>
                                            <TD>{customer.sales_count ?? 0}</TD>
                                            <TD>
                                                <div className="flex justify-end gap-1">
                                                    <Button variant="ghost" size="icon" onClick={() => openEdit(customer)} aria-label="Ubah">
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="text-red-600 hover:bg-red-50"
                                                        onClick={() => destroy(customer)}
                                                        aria-label="Hapus"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TD>
                                        </TR>
                                    ))}
                                </TBody>
                            </Table>
                        </TableWrapper>
                        <Pagination paginator={customers} />
                    </>
                )}
            </Card>

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                title={editing ? 'Ubah Pelanggan' : 'Pelanggan Baru'}
                footer={
                    <>
                        <Button variant="outline" onClick={() => setOpen(false)}>
                            Batal
                        </Button>
                        <Button onClick={submit} disabled={processing}>
                            Simpan
                        </Button>
                    </>
                }
            >
                <form onSubmit={submit} className="space-y-3">
                    <FormField label="Nama" htmlFor="customer-name" error={errors.name}>
                        <Input
                            id="customer-name"
                            value={data.name}
                            autoFocus
                            onChange={(event) => setData('name', event.target.value)}
                        />
                    </FormField>
                    <FormField label="Telepon" htmlFor="customer-phone" error={errors.phone}>
                        <Input id="customer-phone" value={data.phone} onChange={(event) => setData('phone', event.target.value)} />
                    </FormField>
                    <FormField label="Email" htmlFor="customer-email" error={errors.email}>
                        <Input
                            id="customer-email"
                            type="email"
                            value={data.email}
                            onChange={(event) => setData('email', event.target.value)}
                        />
                    </FormField>
                    <FormField label="Alamat" htmlFor="customer-address" error={errors.address}>
                        <Textarea
                            id="customer-address"
                            rows={2}
                            value={data.address}
                            onChange={(event) => setData('address', event.target.value)}
                        />
                    </FormField>
                    <button type="submit" className="hidden" aria-hidden />
                </form>
            </Dialog>
        </AppLayout>
    );
}
