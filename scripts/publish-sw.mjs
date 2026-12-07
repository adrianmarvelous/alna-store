// Menyalin service worker hasil build ke root public agar scope-nya "/",
// sekaligus mengubah path precache menjadi absolut ke /build/.
import { copyFileSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const buildDir = join(root, 'public', 'build');
const publicDir = join(root, 'public');

const swPath = join(buildDir, 'sw.js');

if (!existsSync(swPath)) {
    console.warn('[publish-sw] public/build/sw.js tidak ditemukan, lewati.');
    process.exit(0);
}

let sw = readFileSync(swPath, 'utf8');

sw = sw
    .replace(/"url":"assets\//g, '"url":"/build/assets/')
    .replace(/"url":"manifest\.webmanifest"/g, '"url":"/build/manifest.webmanifest"')
    .replace(/(\{url:")assets\//g, '$1/build/assets/')
    .replace(/(\{url:")manifest\.webmanifest"/g, '$1/build/manifest.webmanifest"');

const workboxChunk = readdirSync(buildDir).find((file) => file.startsWith('workbox-') && file.endsWith('.js'));

if (workboxChunk) {
    sw = sw.replace(/define\(\["\.\/workbox-([a-z0-9]+)"\]/g, 'define(["/build/workbox-$1"]');
}

writeFileSync(join(publicDir, 'sw.js'), sw);
copyFileSync(join(buildDir, 'manifest.webmanifest'), join(publicDir, 'manifest.webmanifest'));

console.log('[publish-sw] public/sw.js disiapkan (scope "/").');