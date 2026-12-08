import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-brand-900 px-4 pb-28 pt-10">
            <div className="mx-auto w-full max-w-sm">
                <div className="mb-6 text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-2xl font-bold text-white shadow-lg">
                        A
                    </div>
                    <h1 className="text-2xl font-bold text-white">ALNA &amp; CO</h1>
                    <p className="mt-1 text-sm text-slate-300">Boutique wanita · masuk untuk mulai melayani</p>
                </div>
                <div className="rounded-2xl bg-white p-6 shadow-2xl">{children}</div>
                <p className="mt-4 text-center text-xs text-slate-400">
                    © {new Date().getFullYear()} Alna &amp; co. Semua hak dilindungi.
                </p>
            </div>
        </div>
    );
}
