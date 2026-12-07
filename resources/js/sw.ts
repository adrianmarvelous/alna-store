/// <reference lib="webworker" />

import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { registerRoute, setCatchHandler } from 'workbox-routing';
import { CacheFirst, NetworkFirst } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope & {
    __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

self.addEventListener('message', (event) => {
    const data = (event as ExtendableMessageEvent).data as { type?: string } | undefined;

    if (data?.type === 'SKIP_WAITING') {
        void self.skipWaiting();
    }
});

self.addEventListener('activate', () => {
    void self.clients.claim();
});

// Halaman: network-first, dengan cache agar halaman yang pernah dibuka tetap bisa diakses offline.
registerRoute(
    ({ request }) => request.mode === 'navigate',
    new NetworkFirst({
        cacheName: 'alana-pages',
        networkTimeoutSeconds: 4,
        plugins: [new CacheableResponsePlugin({ statuses: [0, 200] })],
    }),
);

// Gambar produk dari storage: cache-first.
registerRoute(
    /\/storage\/.*/i,
    new CacheFirst({
        cacheName: 'alana-images',
        plugins: [
            new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 }),
            new CacheableResponsePlugin({ statuses: [0, 200] }),
        ],
    }),
);

// Font eksternal (jika dipakai).
registerRoute(
    /^https:\/\/fonts\.(?:bunny|googleapis|gstatic)\.com\/.*/i,
    new CacheFirst({
        cacheName: 'alana-fonts',
        plugins: [
            new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 }),
            new CacheableResponsePlugin({ statuses: [0, 200] }),
        ],
    }),
);

// Fallback terakhir untuk navigasi yang gagal saat offline.
setCatchHandler(async ({ event }) => {
    const request = (event as FetchEvent).request;

    if (request.mode === 'navigate') {
        const offline = await matchPrecache('/offline.html');

        if (offline) return offline;
    }

    return Response.error();
});
