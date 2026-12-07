import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Trash2, UserCog } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import type { PageProps, User } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField, Input, Select } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Table, TBody, TD, TH, THead, TR, TableWrapper } from '@/components/ui/table';

type ManagedUser = User & { sales_count?: number; created_at?: string };

const emptyForm = { name: '', email: '', password: '', role: 'kasir' as 'admin' | 'kasir', is_active: true };

export default function UsersIndex() {
    const { users, auth } = usePage<PageProps & { users: ManagedUser[] }>().props;
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<ManagedUser | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm<{
        name: string;
        email: string;
        password: string;
        role: 'admin' | 'kasir';
        is_active: boolean;
    }>(emptyForm);

    const openCreate = () => {
        setEditing(null);
        reset();
        clearErrors();
        setOpen(true);
    };

    const openEdit = (user: ManagedUser) => {
        setEditing(user);
        setData({
            name: user.name,
            email: user.email,
            password: '',
            role: user.role,
            is_active: user.is_active,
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
            put(`/users/${editing.id}`, options);
        } else {
            post('/users', options);
        }
    };

    const destroy = (user: ManagedUser) => {
        if (window.confirm(`Hapus pengguna "${user.name}"?`)) {
            router.delete(`/users/${user.id}`, { preserveScroll: true });
        }
    };

    return (
        <AppLayout title="Pengguna">
            <Head title="Pengguna" />

            <PageHeader
                title="Pengguna"
                description="Kelola akun admin dan kasir."
                actions={
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Pengguna Baru
                    </Button>
                }
            />

            <Card>
                {users.length === 0 ? (
                    <EmptyState icon={UserCog} title="Belum ada pengguna" />
                ) : (
                    <TableWrapper>
                        <Table>
                            <THead>
                                <TR>
                                    <TH>Nama</TH>
                                    <TH>Email</TH>
                                    <TH>Peran</TH>
                                    <TH>Status</TH>
                                    <TH>Transaksi</TH>
                                    <TH className="text-right">Aksi</TH>
                                </TR>
                            </THead>
                            <TBody>
                                {users.map((user) => (
                                    <TR key={user.id}>
                                        <TD className="font-medium text-slate-900">
                                            {user.name}
                                            {user.id === auth.user?.id && (
                                                <Badge variant="info" className="ml-2">
                                                    Anda
                                                </Badge>
                                            )}
                                        </TD>
                                        <TD className="text-slate-500">{user.email}</TD>
                                        <TD>
                                            <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                                                {user.role === 'admin' ? 'Admin' : 'Kasir'}
                                            </Badge>
                                        </TD>
                                        <TD>
                                            <Badge variant={user.is_active ? 'success' : 'danger'}>
                                                {user.is_active ? 'Aktif' : 'Nonaktif'}
                                            </Badge>
                                        </TD>
                                        <TD>{user.sales_count ?? 0}</TD>
                                        <TD>
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" onClick={() => openEdit(user)} aria-label="Ubah">
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-red-600 hover:bg-red-50"
                                                    disabled={user.id === auth.user?.id}
                                                    onClick={() => destroy(user)}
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
                title={editing ? 'Ubah Pengguna' : 'Pengguna Baru'}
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
                    <FormField label="Nama" htmlFor="user-name" error={errors.name}>
                        <Input id="user-name" value={data.name} autoFocus onChange={(event) => setData('name', event.target.value)} />
                    </FormField>
                    <FormField label="Email" htmlFor="user-email" error={errors.email}>
                        <Input
                            id="user-email"
                            type="email"
                            value={data.email}
                            onChange={(event) => setData('email', event.target.value)}
                        />
                    </FormField>
                    <FormField
                        label={editing ? 'Password Baru' : 'Password'}
                        htmlFor="user-password"
                        error={errors.password}
                        hint={editing ? 'Kosongkan jika tidak ingin mengubah password.' : 'Minimal 8 karakter.'}
                    >
                        <Input
                            id="user-password"
                            type="password"
                            value={data.password}
                            onChange={(event) => setData('password', event.target.value)}
                        />
                    </FormField>
                    <div className="grid grid-cols-2 gap-3">
                        <FormField label="Peran" htmlFor="user-role" error={errors.role}>
                            <Select
                                id="user-role"
                                value={data.role}
                                onChange={(event) => setData('role', event.target.value as 'admin' | 'kasir')}
                            >
                                <option value="kasir">Kasir</option>
                                <option value="admin">Admin</option>
                            </Select>
                        </FormField>
                        <FormField label="Status" htmlFor="user-active">
                            <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm">
                                <input
                                    id="user-active"
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                                    checked={data.is_active}
                                    onChange={(event) => setData('is_active', event.target.checked)}
                                />
                                Akun aktif
                            </label>
                        </FormField>
                    </div>
                    <button type="submit" className="hidden" aria-hidden />
                </form>
            </Dialog>
        </AppLayout>
    );
}
