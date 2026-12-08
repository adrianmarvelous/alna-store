import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { toast, Toaster } from 'sonner';
import { registerSW } from 'virtual:pwa-register';
import { initOfflineSync } from '@/lib/offline/sync';
import { initInstallPromptCapture } from '@/hooks/use-install-prompt';

const appName = import.meta.env.VITE_APP_NAME || 'Alna & co';

void createInertiaApp({
    title: (title) => (title ? `${title} — ${appName}` : appName),
    resolve: (name) => {
        const pages = import.meta.glob('./pages/**/*.tsx', { eager: true }) as Record<
            string,
            { default: ComponentType<Record<string, unknown>> }
        >;

        const page = pages[`./pages/${name}.tsx`];

        if (!page) {
            throw new Error(`Halaman Inertia tidak ditemukan: ${name}`);
        }

        return page;
    },
    setup({ el, App, props }) {
        createRoot(el).render(
            <>
                <App {...props} />
                <Toaster richColors closeButton position="top-center" />
            </>,
        );
    },
    progress: {
        color: '#059669',
    },
});

initOfflineSync();
initInstallPromptCapture();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
            toast('Versi baru tersedia', {
                description: 'Muat ulang untuk memakai versi terbaru aplikasi.',
                duration: 20000,
                position: 'bottom-center',
                action: {
                    label: 'Muat ulang',
                    onClick: () => void updateSW(true),
                },
            });
        },
        onOfflineReady() {
            toast.success('Aplikasi siap dipakai offline.', { position: 'bottom-center' });
        },
    });
}
