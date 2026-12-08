#!/usr/bin/env bash
# Sinkronkan aset publik Laravel ke document root Hostinger (public_html).
#
# Pemakaian (di server, setelah `git pull`):
#   bash scripts/sync-public.sh
#
# Struktur yang diasumsikan:
#   ~/domains/<domain>/<folder-repo>   <- repo ini
#   ~/domains/<domain>/public_html   <- document root

set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB_ROOT="${WEB_ROOT:-$(cd "$APP_DIR/.." && pwd)/public_html}"

if [ ! -d "$WEB_ROOT" ]; then
    echo "Document root tidak ditemukan: $WEB_ROOT" >&2
    echo "Set variabel WEB_ROOT, mis. WEB_ROOT=~/domains/x/public_html" >&2
    exit 1
fi

echo "App      : $APP_DIR"
echo "Webroot  : $WEB_ROOT"

# 1. Aset hasil build (wajib ada, kalau tidak halaman jadi putih/500).
if [ ! -f "$APP_DIR/public/build/manifest.json" ]; then
    echo "PERINGATAN: public/build/manifest.json tidak ada." >&2
    echo "Jalankan 'npm run build' lalu commit folder public/build." >&2
    exit 1
fi

rm -rf "$WEB_ROOT/build"
cp -R "$APP_DIR/public/build" "$WEB_ROOT/build"
cp "$APP_DIR/public/sw.js" "$WEB_ROOT/sw.js"
cp "$APP_DIR/public/manifest.webmanifest" "$WEB_ROOT/manifest.webmanifest"
cp "$APP_DIR/public/offline.html" "$WEB_ROOT/offline.html"
cp "$APP_DIR/public/apple-touch-icon.png" "$WEB_ROOT/apple-touch-icon.png"
cp "$APP_DIR/public/robots.txt" "$WEB_ROOT/robots.txt"
rm -rf "$WEB_ROOT/icons"
cp -R "$APP_DIR/public/icons" "$WEB_ROOT/icons"

# 2. Front controller yang menunjuk ke vendor aplikasi (folder dideteksi otomatis).
cat > "$WEB_ROOT/index.php" <<PHP
<?php

use Illuminate\\Foundation\\Application;
use Illuminate\\Http\\Request;

define('LARAVEL_START', microtime(true));

\$app_path = __DIR__.'/../$APP_FOLDER';

if (file_exists(\$maintenance = \$app_path.'/storage/framework/maintenance.php')) {
    require \$maintenance;
}

require \$app_path.'/vendor/autoload.php';

\$app = require_once \$app_path.'/bootstrap/app.php';

\$app->handleRequest(Request::capture());
PHP

# 3. Symlink storage untuk gambar produk.
ln -sfn "$APP_DIR/storage/app/public" "$WEB_ROOT/storage"

echo "Selesai. Cek https://domain-anda/ lalu cek $APP_DIR/storage/logs/laravel.log jika masih error."
