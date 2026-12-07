import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import type { Category, PageProps } from '@/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField, Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Table, TBody, TD, TH, THead, TR, TableWrapper } from '@/components/ui/table';

export default function CategoriesIndex() {
    const { categories } = usePage<PageProps & { categories: Category[] }>().props;
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Category | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({ name: '' });

    const openCreate = () => {
        setEditing(null);
        reset();
        clearErrors();
        setOpen(true);
    };

    const openEdit = (category: Category) => {
        setEditing(category);
        setData('name', category.name);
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
            put(`/categories/${editing.id}`, options);
        } else {
            post('/categories', options);
        }
    };

    const destroy = (category: Category) => {
        if (window.confirm(`Hapus kategori "${category.name}"?`)) {
            router.delete(`/categories/${category.id}`, { preserveScroll: true });
        }
    };

    return (
        <AppLayout title="Kategori">
            <Head title="Kategori" />

            <PageHeader
                title="Kategori"
                description="Kelompokkan produk agar mudah dicari di kasir."
                actions={
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Kategori Baru
                    </Button>
                }
            />

            <Card>
                {categories.length === 0 ? (
                    <EmptyState
                        icon={Tags}
                        title="Belum ada kategori"
                        description="Tambahkan kategori pertama Anda."
                        action={<Button onClick={openCreate}>Tambah Kategori</Button>}
                    />
                ) : (
                    <TableWrapper>
                        <Table>
                            <THead>
                                <TR>
                                    <TH>Nama</TH>
                                    <TH>Slug</TH>
                                    <TH>Jumlah Produk</TH>
                                    <TH className="text-right">Aksi</TH>
                                </TR>
                            </THead>
                            <TBody>
                                {categories.map((category) => (
                                    <TR key={category.id}>
                                        <TD className="font-medium text-slate-900">{category.name}</TD>
                                        <TD className="text-slate-500">{category.slug}</TD>
                                        <TD>{category.products_count ?? 0}</TD>
                                        <TD>
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" onClick={() => openEdit(category)} aria-label="Ubah">
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-red-600 hover:bg-red-50"
                                                    onClick={() => destroy(category)}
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
                )}
            </Card>

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                title={editing ? 'Ubah Kategori' : 'Kategori Baru'}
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
                <form onSubmit={submit}>
                    <FormField label="Nama Kategori" htmlFor="name" error={errors.name}>
                        <Input
                            id="name"
                            value={data.name}
                            autoFocus
                            onChange={(event) => setData('name', event.target.value)}
                            placeholder="Contoh: Dress"
                        />
                    </FormField>
                    <button type="submit" className="hidden" aria-hidden />
                </form>
            </Dialog>
        </AppLayout>
    );
}
