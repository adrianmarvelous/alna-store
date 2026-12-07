# Alana & co — Rencana Proyek

> Aplikasi POS (Point of Sale) berbasis **Laravel 13 + React (Inertia.js)**, arsitektur SPA, dan dapat dipasang sebagai **PWA** (installable + offline-ready).
> Domain: butik pakaian wanita.
> Status dokumen: **rencana** — belum ada dependency yang di-install.

---

## 1. Ringkasan

| Item | Nilai |
|---|---|
| Nama proyek | Alana & co |
| Jenis usaha | Butik / toko baju perempuan |
| Folder kerja | `C:\xampp\htdocs\alana` |
| Framework backend | Laravel **13.11** (rilis terbaru saat dokumen dibuat, Des 2026) |
| PHP | **8.5.12** (NTS, VC22 x64) |
| Database | MySQL/MariaDB **10.4.21** (XAMPP) — DB baru `alana_pos` |
| Frontend | React **19** + TypeScript + Inertia.js **3** + Vite **8** |
| Styling | Tailwind CSS **v4** |
| Offline/PWA | `vite-plugin-pwa` (Workbox) + Dexie (antrian transaksi offline) |
| State kasir | Zustand (cart) — sumber data utama tetap Inertia props |
| Auth | Custom session auth (`LoginController` + throttle), tanpa registrasi publik |
| Bahasa UI | Indonesia (format Rupiah, tanggal `id-ID`) |

### Prinsip arsitektur

1. **Monolith SPA** — semua halaman dirender lewat Inertia, tanpa API publik terpisah. Tidak ada reload halaman penuh, sehingga terasa seperti SPA.
2. **Satu sumber kebenaran** — validasi & aturan bisnis di FormRequest/Action Laravel; frontend hanya lapisan tampilan.
3. **Transaksi atomik** — checkout berjalan dalam `DB::transaction()` + row lock (`lockForUpdate`) pada produk agar stok tidak minus saat multi-kasir.
4. **Uang sebagai decimal** — `decimal(15,2)` di DB, hindari akumulasi float di JS, helper `formatRupiah()`.
5. **Audit-friendly** — setiap perubahan stok tercatat di `stock_movements`; transaksi tidak pernah dihapus (hanya `void`).

---

## 2. Cakupan Fitur

### Fase 0 — Fondasi
- Scaffold `laravel/laravel:^13.0`, lalu setup **manual** Inertia v3 + React 19 + TypeScript + Tailwind v4 (starter kit resmi memakai tooling `vite-plus` eksperimental yang menyulitkan PWA).
- Konfigurasi DB MySQL, migrasi awal, seeder demo.
- Layout aplikasi: sidebar, topbar, toast, dialog konfirmasi (tema gelap ditunda).

### Fase 1 — Master Data
- **Kategori**: CRUD, slug otomatis, cegah hapus jika masih dipakai produk.
- **Produk**: CRUD, SKU & barcode unik, harga beli/jual, stok, stok minimum, gambar, status aktif/nonaktif, pencarian + filter kategori + pagination server-side.
- **Pelanggan** (opsional, default "Umum"): CRUD ringan.
- **Pengguna & Peran**: admin dapat menambah kasir; peran `admin` / `kasir`.

### Fase 2 — Kasir (POS)
- Grid produk + pencarian (nama/SKU/barcode) + filter kategori.
- Keranjang: tambah/kurang qty, ubah harga (khusus admin), diskon item & total, catatan.
- Pembayaran: tunai (hitung kembalian), QRIS, kartu debit/kredit; validasi bayar < total ditolak.
- Simpan transaksi â†’ nomor invoice otomatis (`INV-YYYYMMDD-0001`), kurangi stok, catat `stock_movements`.
- Struk: tampilan cetak (58mm/80mm) + tombol print; cetak di tab terpisah.
- Shortcut keyboard: `F2` cari produk, `F4` bayar, `Esc` tutup dialog.

### Fase 3 — Stok
- Riwayat pergerakan stok (in/out/adjustment) dengan filter produk & tanggal.
- Form penyesuaian stok (stock opname) dengan alasan wajib.
- Peringatan stok minimum di dashboard & badge pada produk.

### Fase 4 — Laporan
- Laporan penjualan per rentang tanggal: omzet, jumlah transaksi, rata-rata, metode bayar, grafik harian.
- Laporan produk terlaris (qty & omzet).
- Laporan stok & nilai inventori.
- Export CSV untuk setiap laporan.
- Void transaksi (stok dikembalikan) khusus admin + alasan wajib.

### Fase 5 — PWA
- Manifest (nama, ikon 192/512/maskable, `display: standalone`, theme color).
- Service worker: precache app shell & aset build, runtime cache gambar/ikon, fallback `offline.html` untuk navigasi tak ter-cache.
- Install prompt (`beforeinstallprompt`) + indikator status online/offline.
- **Mode offline kasir**: antrian transaksi di IndexedDB (Dexie), auto-sync saat online, idempotency key agar tidak dobel.
- Update notifier saat service worker versi baru tersedia.

### Fase 6 — Polish
- Dashboard: kartu ringkasan hari ini, grafik 7 hari, transaksi terakhir, stok kritis.
- Pengaturan toko: nama, alamat, telp, persen pajak, footer struk, logo.
- Seeder demo realistis, factory, dan test fitur inti.

---

## 3. Struktur Folder (target)

```
alana/
â”œâ”€ docs/                          # dokumen perencanaan
â”œâ”€ app/
â”‚  â”œâ”€ Actions/Sales/              # CheckoutAction, VoidSaleAction
â”‚  â”œâ”€ Actions/Stock/              # AdjustStockAction
â”‚  â”œâ”€ Http/Controllers/           # Dashboard, Category, Product, Pos, Sale, Stock, Report, Setting
â”‚  â”œâ”€ Http/Requests/              # validasi per form
â”‚  â”œâ”€ Http/Middleware/            # EnsureRole
â”‚  â”œâ”€ Models/                     # Product, Category, Sale, SaleItem, StockMovement, Customer, Setting
â”‚  â””â”€ Policies/
â”œâ”€ database/
â”‚  â”œâ”€ migrations/
â”‚  â””â”€ seeders/                    # DemoSeeder (kategori, produk, transaksi contoh)
â”œâ”€ resources/
â”‚  â”œâ”€ css/app.css                 # Tailwind v4
â”‚  â””â”€ js/
â”‚     â”œâ”€ app.tsx                  # entry Inertia + registrasi PWA
â”‚     â”œâ”€ components/              # ui/, pos/, layout/
â”‚     â”œâ”€ layouts/                 # AppLayout, PosLayout, AuthLayout
â”‚     â”œâ”€ pages/                   # dashboard, products, pos, sales, stock, reports, settings, auth
â”‚     â”œâ”€ lib/                     # format.ts (rupiah/tanggal), offline/ (dexie, sync)
â”‚     â”œâ”€ stores/                  # cart.ts (zustand)
â”‚     â””â”€ types/                   # index.d.ts (PageProps, model types)
â”œâ”€ routes/web.php
â””â”€ vite.config.ts                 # react + tailwind + VitePWA
```

---

## 4. Alur Data Utama

### Checkout
```
POS page (React)
  â””â”€ POST /pos/checkout  (items[], payment_method, paid, discount, note, idempotency_key)
       â””â”€ CheckoutRequest (validasi)
            â””â”€ CheckoutAction
                 â”œâ”€ DB::transaction
                 â”‚   â”œâ”€ produk lockForUpdate â†’ cek stok
                 â”‚   â”œâ”€ buat Sale + SaleItem (snapshot nama & harga)
                 â”‚   â”œâ”€ decrement stok + StockMovement(type=out)
                 â”‚   â””â”€ generate invoice_no (retry jika bentrok)
                 â””â”€ redirect ke halaman struk
```
Jika offline: payload disimpan di IndexedDB (`pending_sales`) dengan `idempotency_key` (UUID), dikirim saat `navigator.onLine` atau event `online`.

### Stok
Semua perubahan stok **hanya** melalui `AdjustStockAction` agar ledger konsisten (tidak ada update kolom stok langsung dari controller).

---

## 5. Peran & Hak Akses

| Fitur | Admin | Kasir |
|---|---|---|
| Dashboard | âœ… | âœ… (ringkas) |
| Kasir / POS | âœ… | âœ… |
| Riwayat transaksi sendiri | âœ… | âœ… |
| Void transaksi | âœ… | âŒ |
| Master produk & kategori | âœ… (CRUD) | ðŸ‘ read-only |
| Penyesuaian stok | âœ… | âŒ |
| Laporan & export | âœ… | âŒ |
| Kelola pengguna | âœ… | âŒ |
| Pengaturan toko | âœ… | âŒ |

Implementasi: kolom `role` pada `users` + middleware `EnsureRole` + Policy. Tanpa package permission tambahan pada MVP.

---

## 6. Kebutuhan Non-Fungsional

- **Performa**: index `(is_active, category_id)` dan `barcode` pada produk; grid POS memakai pagination + `debounce` 300ms; bundle awal < 500 KB gzip (route-level code splitting).
- **Keamanan**: session auth + CSRF (bawaan Inertia), otorisasi Policy di setiap endpoint, rate limit 60 req/menit, total & kembalian **dihitung ulang di server** (jangan percaya angka dari client).
- **Aksesibilitas**: kontras AA, navigasi keyboard, `aria-label` pada tombol ikon.
- **Mata uang**: IDR tanpa desimal di tampilan (`Rp 25.000`), pembulatan di server.
- **Zona waktu**: `Asia/Jakarta`, format tanggal `d/m/Y H:i`.

---

## 7. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Composer lokal **2.5.4** terlalu lama untuk Laravel 13 | gagal install | `composer self-update` sebelum `create-project` |
| PHP **8.5** masih baru — sebagian paket belum deklarasi dukungan | warning/deprecation | pakai versi terbaru paket, jangan pin versi lama; cek `composer why-not` |
| MariaDB 10.4 tidak mendukung sebagian fitur MySQL 8 (`CHECK`, fungsi JSON) | migrasi gagal | hindari fitur khusus MySQL 8; validasi di PHP |
| Multi-kasir bersamaan â†’ oversell | stok minus | `lockForUpdate` + unique invoice dengan retry |
| Transaksi offline ganda saat sync | data dobel | `idempotency_key` unik di tabel `sales` |
| Service worker cache basi | UI lama | `navigateFallback` + banner "versi baru tersedia" |
| Printer thermal 58mm | layout struk rusak | CSS `@media print` terpisah, lebar 58mm & 80mm |

---

## 8. Kriteria Selesai (Definition of Done)

1. `php artisan migrate:fresh --seed` sukses di MySQL `alana_pos`; seeder membuat ≥ 3 kategori, ≥ 20 produk, 1 akun admin.
2. Login admin & kasir berfungsi; kasir mendapat 403 di `/reports`, `/products` (non-GET), dan `/stock/adjust`.
3. Alur kasir: pilih produk â†’ bayar tunai â†’ struk tampil â†’ stok berkurang â†’ tercatat di riwayat stok.
4. Laporan hari ini tampil dan bisa di-export CSV.
5. `npm run build` sukses; Lighthouse memenuhi syarat "installable" (manifest valid + SW aktif).
6. Mode offline: checkout masuk antrian â†’ online â†’ transaksi terkirim otomatis tanpa duplikasi.
7. `php artisan test` hijau untuk test kritis: checkout, validasi stok, otorisasi peran, void.

---

## 9. Perintah Setup (sudah dijalankan — lihat `README.md`)

```powershell
# Composer global (2.5.4) tidak bisa self-update tanpa admin,
# sehingga dipakai composer.phar 2.11.3 untuk `create-project`.

composer create-project laravel/laravel:^13.0 alana
composer require inertiajs/inertia-laravel
npm install react react-dom @inertiajs/react @vitejs/plugin-react typescript
npm install zustand dexie lucide-react sonner clsx tailwind-merge class-variance-authority
npm install -D vite-plugin-pwa

# DB (XAMPP MySQL harus aktif)
& "C:\xampp\mysql\bin\mysql.exe" -u root -e "CREATE DATABASE alana_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

php artisan storage:link
php artisan migrate --seed
npm run build
php artisan serve
```

---

## 10. Status Implementasi

| Area | Status |
|---|---|
| Auth & peran (admin/kasir) | ? selesai |
| Master data (kategori, produk, pelanggan, pengguna) | ? selesai |
| Kasir POS + pembayaran + struk | ? selesai |
| Ledger stok + stock opname | ? selesai |
| Laporan + export CSV + void | ? selesai |
| PWA (manifest, SW, offline queue, install prompt) | ? selesai & diuji di browser |
| Test suite | ? 26 test lulus |
| Theme gelap | ? ditunda |
| Code splitting bundle (<500 KB) | ? ditunda (bundle 628 KB / 188 KB gzip) |

---
## 11. Dokumen Terkait

- [SCHEMA.md](./SCHEMA.md) — struktur tabel, relasi, definisi route.
- [TASKS.md](./TASKS.md) — checklist eksekusi per fase.
