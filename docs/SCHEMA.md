# Alna & co — Skema Database & Route

> Referensi teknis untuk implementasi. Semua uang: `decimal(15,2)`. Semua qty stok: `integer`. Semua tabel memakai `id` bigint auto-increment.

---

## 1. ERD

```mermaid
erDiagram
    USERS ||--o{ SALES : "memproses"
    USERS ||--o{ STOCK_MOVEMENTS : "mencatat"
    CATEGORIES ||--o{ PRODUCTS : "memiliki"
    PRODUCTS ||--o{ SALE_ITEMS : "terjual"
    PRODUCTS ||--o{ STOCK_MOVEMENTS : "berubah"
    SALES ||--|{ SALE_ITEMS : "berisi"
    CUSTOMERS ||--o{ SALES : "membeli"
    SALES ||--o{ STOCK_MOVEMENTS : "referensi"

    USERS {
        bigint id PK
        string name
        string email UK
        string password
        enum role "admin|kasir"
        boolean is_active
        timestamps
    }
    CATEGORIES {
        bigint id PK
        string name
        string slug UK
        timestamps
    }
    PRODUCTS {
        bigint id PK
        bigint category_id FK
        string sku UK
        string barcode UK "nullable"
        string name
        string unit "pcs (fashion)"
        decimal cost_price
        decimal sell_price
        integer stock
        integer min_stock
        string image_path "nullable"
        boolean is_active
        timestamps
    }
    CUSTOMERS {
        bigint id PK
        string name
        string phone "nullable"
        string email "nullable"
        string address "nullable"
        timestamps
    }
    SALES {
        bigint id PK
        string invoice_no UK
        uuid idempotency_key UK
        bigint user_id FK
        bigint customer_id FK "nullable"
        decimal subtotal
        decimal discount
        decimal tax
        decimal packing_fee
        decimal shipping_fee
        decimal total
        decimal paid
        decimal change
        enum payment_method "cash|qris|debit|credit"
        enum status "completed|void"
        string note "nullable"
        text void_reason "nullable"
        timestamp voided_at "nullable"
        timestamps
    }
    SALE_ITEMS {
        bigint id PK
        bigint sale_id FK
        bigint product_id FK
        string product_name "snapshot"
        string sku "snapshot"
        decimal price
        integer qty
        decimal discount
        decimal subtotal
    }
    STOCK_MOVEMENTS {
        bigint id PK
        bigint product_id FK
        bigint user_id FK
        enum type "in|out|adjustment"
        integer qty "selalu positif"
        integer stock_before
        integer stock_after
        string reference_type "nullable: sale"
        bigint reference_id "nullable"
        string note "nullable"
        timestamps
    }
    SETTINGS {
        bigint id PK
        string key UK
        text value
        timestamps
    }
```

---

## 2. Detail Migrasi

### `users` (modifikasi starter kit)
```php
$table->enum('role', ['admin', 'kasir'])->default('kasir')->after('password');
$table->boolean('is_active')->default(true)->after('role');
```
Seeder: `admin@alna.test / password`, `kasir@alna.test / password`.

### `categories`
```php
$table->string('name');
$table->string('slug')->unique();
```

### `products`
```php
$table->foreignId('category_id')->constrained()->restrictOnDelete();
$table->string('sku')->unique();
$table->string('barcode')->nullable()->unique();
$table->string('name');
$table->string('unit', 20)->default('pcs');
$table->decimal('cost_price', 15, 2)->default(0);
$table->decimal('sell_price', 15, 2);
$table->integer('stock')->default(0);
$table->integer('min_stock')->default(0);
$table->string('image_path')->nullable();
$table->boolean('is_active')->default(true);
$table->index(['is_active', 'category_id']);
$table->index('name');
```
> Catatan: `restrictOnDelete` memenuhi aturan "kategori tidak bisa dihapus jika dipakai produk".

### `customers`
```php
$table->string('name');
$table->string('phone', 30)->nullable();
$table->string('email')->nullable();
$table->text('address')->nullable();
$table->index('name');
```

### `sales`
```php
$table->string('invoice_no', 30)->unique();
$table->uuid('idempotency_key')->unique();
$table->foreignId('user_id')->constrained()->restrictOnDelete();
$table->foreignId('customer_id')->nullable()->constrained()->nullOnDelete();
$table->decimal('subtotal', 15, 2);
$table->decimal('discount', 15, 2)->default(0);
$table->decimal('tax', 15, 2)->default(0);
$table->decimal('packing_fee', 15, 2)->default(0);
$table->decimal('shipping_fee', 15, 2)->default(0);
$table->decimal('total', 15, 2);
$table->decimal('paid', 15, 2);
$table->decimal('change', 15, 2)->default(0);
$table->enum('payment_method', ['cash', 'qris', 'debit', 'credit']);
$table->enum('status', ['completed', 'void'])->default('completed');
$table->string('note')->nullable();
$table->text('void_reason')->nullable();
$table->timestamp('voided_at')->nullable();
$table->index(['status', 'created_at']);
$table->index('created_at');
```

### `sale_items`
```php
$table->foreignId('sale_id')->constrained()->cascadeOnDelete();
$table->foreignId('product_id')->constrained()->restrictOnDelete();
$table->string('product_name');   // snapshot
$table->string('sku')->nullable(); // snapshot
$table->decimal('price', 15, 2);
$table->integer('qty');
$table->decimal('discount', 15, 2)->default(0);
$table->decimal('subtotal', 15, 2);
```

### `stock_movements`
```php
$table->foreignId('product_id')->constrained()->cascadeOnDelete();
$table->foreignId('user_id')->constrained()->restrictOnDelete();
$table->enum('type', ['in', 'out', 'adjustment']);
$table->integer('qty');            // selalu positif
$table->integer('stock_before');
$table->integer('stock_after');
$table->string('reference_type')->nullable();
$table->unsignedBigInteger('reference_id')->nullable();
$table->string('note')->nullable();
$table->index(['product_id', 'created_at']);
```

### `settings`
```php
$table->string('key', 50)->unique();
$table->text('value')->nullable();
```
Key default: `store_name`, `store_address`, `store_phone`, `tax_percent`, `receipt_footer`, `currency`.

---

## 3. Aturan Bisnis Penting

| Aturan | Lokasi implementasi |
|---|---|
| Total dihitung ulang dari item (bukan dari client) | `CheckoutAction` |
| Biaya packing tetap Rp1.000 (`CheckoutAction::PACKING_FEE`), ongkir dari input kasir (`shipping_fee`) | `CheckoutAction` |
| `paid >= total` untuk `cash`, tanpa validasi ini untuk non-cash | `CheckoutRequest::withValidator` |
| Stok tidak boleh negatif saat checkout | `CheckoutAction` (`lockForUpdate`) |
| Invoice `INV-{Ymd}-{seq}` per hari, retry 3× bila bentrok | `InvoiceNumber` support class |
| Void: hanya admin, hanya `completed`, stok dikembalikan + `StockMovement(type=in)` | `VoidSaleAction` |
| Hapus kategori ditolak jika `products_count > 0` | `CategoryController@destroy` |
| Semua mutasi stok lewat `AdjustStockAction` | Action class |

---

## 4. Route (`routes/web.php`)

```php
// Guest
Route::middleware('guest')->group(function () {
    Route::get('login', [AuthController::class, 'create'])->name('login');
    Route::post('login', [AuthController::class, 'store']);
});

// Auth
Route::middleware(['auth', 'verified'])->group(function () {
    Route::post('logout', [AuthController::class, 'destroy'])->name('logout');
    Route::get('/', fn () => redirect()->route('dashboard'));
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Kasir
    Route::get('pos', [PosController::class, 'index'])->name('pos.index');
    Route::get('pos/products', [PosController::class, 'products'])->name('pos.products'); // JSON untuk grid
    Route::post('pos/checkout', CheckoutController::class)->name('pos.checkout');

    // Riwayat transaksi (kasir: milik sendiri)
    Route::get('sales', [SaleController::class, 'index'])->name('sales.index');
    Route::get('sales/{sale}/receipt', [SaleController::class, 'receipt'])->name('sales.receipt');

    // Master data (read-only untuk kasir)
    Route::get('products', [ProductController::class, 'index'])->name('products.index');
    Route::resource('products', ProductController::class)->except(['index'])->middleware('role:admin');
    Route::resource('categories', CategoryController::class)->middleware('role:admin');

    // Admin only
    Route::middleware('role:admin')->group(function () {
        Route::resource('customers', CustomerController::class)->except(['show']);
        Route::resource('users', UserController::class)->except(['show']);
        Route::post('sales/{sale}/void', [SaleController::class, 'void'])->name('sales.void');
        Route::get('stock-movements', [StockMovementController::class, 'index'])->name('stock.index');
        Route::post('stock-movements', [StockMovementController::class, 'store'])->name('stock.store');
        Route::get('reports/sales', [ReportController::class, 'sales'])->name('reports.sales');
        Route::get('reports/sales/export', [ReportController::class, 'exportSales'])->name('reports.sales.export');
        Route::get('reports/products', [ReportController::class, 'products'])->name('reports.products');
        Route::get('reports/stock', [ReportController::class, 'stock'])->name('reports.stock');
        Route::get('settings', [SettingController::class, 'edit'])->name('settings.edit');
        Route::put('settings', [SettingController::class, 'update'])->name('settings.update');
    });
});
```

> Route `pos/products` mengembalikan JSON ringkas (`id, name, sku, sell_price, stock, image_url, category`) untuk grid; dipanggil dengan `router.reload({ only: [...] })` atau `fetch` biasa.

---

## 5. Kontrak Request `POST /pos/checkout`

```jsonc
{
  "idempotency_key": "3f1c...-uuid-v4",
  "customer_id": null,
  "payment_method": "cash",
  "paid": 50000,
  "discount": 0,
  "shipping_fee": 0,
  "note": "",
  "items": [
    { "product_id": 12, "qty": 2, "discount": 0 }
  ]
}
```
Respons sukses: `302 → /sales/{id}/receipt`. Respons gagal: `422 { message, errors }`.
Respons duplikat `idempotency_key`: `200` dengan data sale yang sudah ada (idempoten).

---

## 6. Indeks & Volume

Diperkirakan 1 cabang, ±500 produk, ±200 transaksi/hari (±6.000 baris `sale_items`/hari). Index pada `sales.created_at` cukup untuk laporan harian; agregasi laporan memakai `whereBetween(created_at)` + `groupBy(date(created_at))` selama data < 5 juta baris.
