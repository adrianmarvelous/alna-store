# Alana & co

Aplikasi **Point of Sale (POS)** untuk **Alana & co — butik pakaian wanita**. Dibangun dengan **Laravel 13 + React 19 (Inertia.js)**: arsitektur SPA tanpa reload halaman, dapat dipasang sebagai **PWA**, dan mendukung **transaksi offline** dengan sinkronisasi otomatis.

---

## Fitur

- **Autentikasi & peran** — Admin dan Kasir (login session, tanpa registrasi publik).
- **Master data** — Kategori fashion, Produk (SKU/barcode/harga/stok/foto), Pelanggan, Pengguna.
- **Kasir (POS)** — Grid produk, pencarian & scan barcode, keranjang (qty, diskon, catatan), pembayaran tunai/QRIS/debit/kredit, kembalian otomatis, shortcut `F2` cari & `F4` bayar.
- **Struk** — Tampilan cetak 58mm / 80mm (`window.print`).
- **Stok** — Ledger `stock_movements`; stok masuk, keluar, dan stock opname (set stok absolut). Stok tidak bisa minus.
- **Laporan** — Penjualan per rentang tanggal, produk terlaris, nilai inventori, export CSV. Void transaksi (khusus admin) mengembalikan stok.
- **PWA** — Manifest + service worker (network-first navigasi, precache aset, fallback halaman offline), prompt update versi, tombol install.
- **Offline-first kasir** — Transaksi saat offline disimpan di IndexedDB (Dexie) dengan `idempotency_key`, dikirim otomatis saat online tanpa duplikasi.

---

## Stack

| Bagian | Teknologi |
|---|---|
| Backend | Laravel 13 (`13.45`), PHP 8.5 |
| Database | MySQL / MariaDB (`alana_pos`) |
| Frontend | React 19, TypeScript, Inertia.js v3 |
| Build | Vite 8 + `laravel-vite-plugin`, Tailwind CSS v4, `vite-plugin-pwa` (`injectManifest`) |
| State | Zustand (keranjang) + Dexie (antrian offline) |
| Tema | Brand rose (`#be123c`), UI netral slate |

---

## Persyaratan

- PHP **8.3+** (diuji pada 8.5.12) dengan ekstensi `pdo_mysql`, `mbstring`, `gd`/`fileinfo`
- Composer **2.8+** (proyek dibuat dengan Composer 2.11)
- Node.js **20+** (diuji pada 24.x) dan npm
- MySQL/MariaDB (XAMPP: Start MySQL)

---

## Instalasi

```powershell
# 1. Dependensi
composer install
npm install

# 2. Environment
Copy-Item .env.example .env
php artisan key:generate

# 3. Database
& "C:\xampp\mysql\bin\mysql.exe" -u root -e "CREATE DATABASE IF NOT EXISTS alana_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
php artisan migrate --seed

# 4. Storage & build
php artisan storage:link
npm run build

# 5. Jalankan
php artisan serve
# buka http://127.0.0.1:8000
```

Mode pengembangan:

```powershell
npm run dev          # terminal 1 (Vite HMR)
php artisan serve    # terminal 2
```

> Service worker hanya aktif pada build produksi (`npm run build`). Pada `npm run dev`, PWA dimatikan agar HMR tidak terganggu.

---

## Akun Demo

| Peran | Email | Password |
|---|---|---|
| Admin | `admin@alana.test` | `password` |
| Kasir | `kasir@alana.test` | `password` |

Seeder membuat katalog butik: **6 kategori** (Atasan, Dress, Bawahan, Outerwear, Hijab, Aksesoris), **27 produk fashion wanita**, 3 pelanggan, dan ±28 transaksi contoh 7 hari terakhir. Stok minimum default 5 pcs; SKU berawalan `AC-`.

---

## Perintah Berguna

```powershell
php artisan test                 # 26 test fitur (SQLite in-memory)
npm run types:check              # TypeScript
npm run build                    # build aset + publish public/sw.js
php artisan migrate:fresh --seed # reset data demo (katalog butik)
```

`npm run build` menjalankan `vite build` lalu `scripts/publish-sw.mjs`, yang menyalin service worker ke root `public/` agar scope-nya `/` dan memperbaiki path precache ke `/build/...`.

---

## Struktur Penting

```
app/Actions/Sales/CheckoutAction.php    # transaksi atomik + lock stok + idempotency
app/Actions/Sales/VoidSaleAction.php    # void + restore stok
app/Actions/Stock/AdjustStockAction.php # satu-satunya jalur mutasi stok
app/Support/InvoiceNumber.php           # INV-YYYYMMDD-####
resources/js/sw.ts                      # service worker (workbox)
resources/js/pages/pos/index.tsx        # UI kasir + antrian offline
resources/js/lib/offline/               # Dexie + sync (CSRF aware)
resources/js/stores/cart.ts             # keranjang (persist localStorage)
resources/css/app.css                   # token warna brand (rose)
```

---

## Catatan PWA & Offline

1. Buka aplikasi sekali saat online agar aset & service worker terpasang.
2. Jika koneksi putus saat halaman kasir sudah terbuka: transaksi tetap bisa dibuat, masuk antrian (`n antre`), lalu terkirim otomatis ketika `online`.
3. Halaman yang pernah dibuka tetap bisa diakses offline (cache network-first); halaman baru menampilkan `offline.html`.
4. Untuk mencoba install: Chrome/Edge → ikon install di address bar, atau tombol **Install** di header aplikasi.

---

## Keamanan

- Semua endpoint memakai session auth + CSRF (Inertia) dan middleware `role:admin` untuk area admin.
- Total, pajak, dan kembalian **dihitung ulang di server**; harga dari client hanya dipakai bila user admin.
- Stok dikunci dengan `SELECT ... FOR UPDATE` pada checkout agar tidak terjadi oversell.
- `idempotency_key` unik di tabel `sales` mencegah transaksi ganda.

Dokumen perencanaan: [docs/PLAN.md](docs/PLAN.md) · [docs/SCHEMA.md](docs/SCHEMA.md) · [docs/TASKS.md](docs/TASKS.md)
