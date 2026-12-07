# Alana & co — Checklist Eksekusi

Status: **selesai** (Desember 2026). Semua item di bawah sudah dijalankan & diverifikasi kecuali yang ditandai `tidak dibuat`.

---

## Fase 0 — Fondasi ?

- [x] Composer lokal 2.5.4 tidak bisa self-update (butuh admin) ? memakai `composer.phar` 2.11.3 untuk create-project
- [x] Scaffold `laravel/laravel:^13.0` ? Laravel Framework **13.45.0**
- [x] Starter kit resmi React (`laravel/react-starter-kit`) **tidak dipakai**: versi main memakai `vite-plus` eksperimental yang menyulitkan integrasi PWA ? setup manual Inertia v3 + React 19 + TS + Tailwind v4
- [x] Pindahkan scaffold ke folder kerja, `docs/` dipertahankan
- [x] DB `alana_pos` dibuat + `.env` (MySQL, `Asia/Jakarta`, locale `id`)
- [x] `npm install` + `zustand dexie` + `-D vite-plugin-pwa`
- [x] `php artisan migrate`
- [x] `AppLayout` (sidebar + topbar), `PosLayout`, `AuthLayout`
- [x] Helper `lib/format.ts`: Rupiah, tanggal/waktu `id-ID`, label pembayaran
- [x] Komponen UI: Button, Input/Select/Textarea/Label, Card, Dialog, Table, Badge, Pagination, EmptyState, PageHeader
- [x] `[tidak dibuat]` Theme toggle light/dark — ditunda, UI fokus mode terang

## Fase 1 — Master Data ?

- [x] Migrasi + model: `categories`, `products`, `customers`, `settings`
- [x] Modifikasi `users`: `role` (admin/kasir), `is_active` + middleware `EnsureRole` (alias `role`) + gate `void-sale`
- [x] Factory: User (state admin/inactive), Category, Product, Customer
- [x] `DemoSeeder`: 6 kategori, 27 produk fashion wanita, 3 pelanggan, ±28 transaksi 7 hari terakhir
- [x] `CategoryController` + halaman CRUD (dialog) + guard hapus bila dipakai produk
- [x] `ProductController` + halaman CRUD, upload gambar (`storage/app/public/products`), filter/pagination
- [x] `CustomerController` + CRUD (dialog)
- [x] `UserController` (admin) — tambah kasir/admin, reset password, nonaktifkan, guard akun sendiri
- [x] Stok tidak bisa diubah lewat form edit produk (harus lewat modul stok)
- [x] Test `MasterDataTest` (403 kasir, initial stock movement, guard kategori, update tanpa ubah stok, login)

## Fase 2 — Kasir (POS) ?

- [x] Migrasi `sales`, `sale_items` + model + relasi
- [x] `InvoiceNumber` (`INV-Ymd-####`, retry 3x)
- [x] `CheckoutRequest` (uuid idempotency, qty, metode, paid)
- [x] `CheckoutAction`: transaksi DB, `lockForUpdate`, snapshot harga, total dihitung server, movement `out`
- [x] Halaman POS: grid produk, search debounce-less client filter, filter kategori, scan barcode via Enter
- [x] `stores/cart.ts` (Zustand + persist): qty, hapus, diskon per item (API tersedia), clear
- [x] Dialog pembayaran: Tunai/QRIS/Debit/Kredit, nominal cepat, kembalian, diskon total, pelanggan, catatan
- [x] Halaman struk `sales/receipt.tsx` + CSS print 58mm/80mm
- [x] Shortcut `F2` (cari) & `F4` (bayar), `Esc` tutup dialog
- [x] Test `CheckoutTest`: happy path, idempotency, stok kurang, bayar kurang, total server-side, pajak

## Fase 3 — Stok ?

- [x] Migrasi `stock_movements` + model (label tipe)
- [x] `AdjustStockAction` (in/out/adjustment, cegah stok minus)
- [x] Halaman riwayat stok + filter produk/tipe/tanggal + pagination
- [x] Form penyesuaian stok (alasan wajib min. 3 karakter)
- [x] Badge stok menipis di dashboard, produk, dan laporan stok
- [x] Test `StockMovementTest`

## Fase 4 — Laporan ?

- [x] `ReportController`: penjualan (ringkasan + metode bayar + harian), produk terlaris, stok
- [x] Filter tanggal pada laporan penjualan & produk
- [x] Export CSV: penjualan, produk, stok (BOM UTF-8 agar rapi di Excel)
- [x] `VoidSaleAction` (admin, alasan wajib, stok kembali, status void)
- [x] Halaman detail transaksi + dialog void
- [x] Test `VoidSaleTest`, `ReportTest`

## Fase 5 — PWA ?

- [x] `vite-plugin-pwa` **injectManifest** dengan `resources/js/sw.ts` kustom: network-first untuk navigasi, cache-first gambar/font, fallback `matchPrecache('/offline.html')`
- [x] Ikon 192/512/maskable + apple-touch (dibuat via System.Drawing)
- [x] `public/offline.html` diprecache eksplisit (additionalManifestEntries) + catch handler navigasi
- [x] Catatan: pendekatan awal `navigateFallback` (mode app-shell) membuat SEMUA navigasi dilayani `offline.html`; diganti ke `setCatchHandler` + `matchPrecache` agar hanya dipakai saat jaringan gagal
- [x] Registrasi SW di `app.tsx` via `virtual:pwa-register` + toast "versi baru tersedia"
- [x] `useOnlineStatus` + badge online/offline
- [x] `lib/offline/db.ts` (Dexie `pendingSales`), `lib/offline/sync.ts` (CSRF aware, status failed)
- [x] Checkout offline ? antrian; auto-sync saat `online`; idempotency mencegah duplikasi
- [x] Tombol Install (`beforeinstallprompt`) di header
- [x] Verifikasi browser: controller scope `/`, precache 9 entri, offline nav ? `offline.html`, antrian 1 ? 0 setelah online

## Perubahan Domain (Des 2026)

- Rebranding **Alana POS -> Alana & co** (butik pakaian wanita): nama app, manifest PWA, ikon, palet warna (rose), halaman offline, struk, dan pengaturan toko.
- Katalog demo diganti 6 kategori fashion (Atasan, Dress, Bawahan, Outerwear, Hijab, Aksesoris) dengan 27 produk, `min_stock` 5, SKU prefix `AC-`.
- Tanpa varian ukuran/warna (sesuai keputusan: 1 SKU = 1 produk).

## Fase 6 — Polish & Serah Terima ?

- [x] Dashboard: kartu hari ini, grafik 7 hari, transaksi terakhir, stok kritis
- [x] Pengaturan toko (nama, alamat, telp, pajak %, footer struk) + pratinjau struk
- [x] Seeder demo realistis
- [x] `php artisan test` ? 26 test lulus
- [x] `npx tsc --noEmit` bersih, `npm run build` sukses
- [x] `README.md` (instalasi, akun demo, PWA/offline, keamanan)
- [x] Dokumen rencana diperbarui

## Verifikasi Akhir

```powershell
php artisan test          # 26 passed
npm run types:check       # clean
npm run build             # sukses + public/sw.js
```

## Catatan Environment

- MySQL harus aktif (XAMPP) sebelum migrate.
- `php artisan storage:link` sudah dijalankan; wajib untuk gambar produk.
- Build produksi + `php artisan serve` untuk menguji service worker (`npm run dev` tidak mendaftarkan SW).
- Ukuran bundle utama 628 KB (188 KB gzip); peringatan >500 KB dari Vite masih muncul — kandidat optimasi berikutnya (code splitting per halaman).