import { Head, useForm } from '@inertiajs/react';
import { Loader2, LogIn } from 'lucide-react';
import type { FormEvent } from 'react';
import AuthLayout from '@/layouts/auth-layout';
import { Button } from '@/components/ui/button';
import { FormField, Input } from '@/components/ui/input';

export default function Login() {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post('/login', { onFinish: () => reset('password') });
    };

    return (
        <AuthLayout>
            <Head title="Masuk" />
            <form onSubmit={submit} className="space-y-4">
                <FormField label="Email" htmlFor="email" error={errors.email}>
                    <Input
                        id="email"
                        type="email"
                        autoComplete="username"
                        autoFocus
                        value={data.email}
                        onChange={(event) => setData('email', event.target.value)}
                        placeholder="admin@alana.test"
                    />
                </FormField>

                <FormField label="Password" htmlFor="password" error={errors.password}>
                    <Input
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        value={data.password}
                        onChange={(event) => setData('password', event.target.value)}
                        placeholder="••••••••"
                    />
                </FormField>

                <label className="flex items-center gap-2 text-sm text-slate-600">
                    <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        checked={data.remember}
                        onChange={(event) => setData('remember', event.target.checked)}
                    />
                    Ingat saya
                </label>

                <Button type="submit" className="w-full" size="lg" disabled={processing}>
                    {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                    Masuk
                </Button>

                <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                    <p className="font-medium text-slate-700">Akun demo</p>
                    <p>Admin: admin@alana.test / password</p>
                    <p>Kasir: kasir@alana.test / password</p>
                </div>
            </form>
        </AuthLayout>
    );
}
