import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const root = import.meta.dirname;

const manifest = {
    id: '/',
    name: 'Alna & co',
    short_name: 'Alna & co',
    description: 'Boutique wanita Alna & co — aplikasi kasir (POS) yang cepat, bisa dipasang, dan siap offline.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#fff7f8',
    theme_color: '#be123c',
    lang: 'id',
    categories: ['shopping', 'business'],
    icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
};

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
        VitePWA({
            strategies: 'injectManifest',
            srcDir: 'resources/js',
            filename: 'sw.ts',
            registerType: 'autoUpdate',
            injectRegister: false,
            base: '/',
            scope: '/',
            manifest,
            injectManifest: {
                globPatterns: ['**/*.{js,css,html,png,svg,ico,woff,woff2}'],
                additionalManifestEntries: [
                    { url: '/offline.html', revision: 'v2' },
                    { url: '/icons/icon-192.png', revision: 'v1' },
                    { url: '/icons/icon-512.png', revision: 'v1' },
                    { url: '/icons/icon-maskable-512.png', revision: 'v1' },
                    { url: '/apple-touch-icon.png', revision: 'v1' },
                ],
            },
            devOptions: {
                enabled: false,
            },
        }),
    ],
    resolve: {
        alias: {
            '@': path.resolve(root, 'resources/js'),
        },
    },
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});