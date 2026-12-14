export interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'kasir';
    is_active: boolean;
}

export interface Category {
    id: number;
    name: string;
    slug: string;
    products_count?: number;
}

export interface Product {
    id: number;
    category_id: number;
    category?: Category;
    sku: string;
    barcode: string | null;
    name: string;
    unit: string;
    cost_price: string;
    sell_price: string;
    stock: number;
    min_stock: number;
    image_path: string | null;
    image_url: string | null;
    is_active: boolean;
}

export interface Customer {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    sales_count?: number;
}

export interface SaleItem {
    id: number;
    sale_id: number;
    product_id: number;
    product_name: string;
    sku: string | null;
    price: string;
    qty: number;
    discount: string;
    subtotal: string;
}

export type PaymentMethod = 'cash' | 'qris' | 'debit' | 'credit';

export interface Sale {
    id: number;
    invoice_no: string;
    user_id: number;
    customer_id: number | null;
    subtotal: string;
    discount: string;
    tax: string;
    packing_fee: string;
    shipping_fee: string;
    total: string;
    paid: string;
    change: string;
    payment_method: PaymentMethod;
    status: 'completed' | 'void';
    note: string | null;
    void_reason: string | null;
    voided_at: string | null;
    created_at: string;
    items?: SaleItem[];
    items_count?: number;
    user?: Pick<User, 'id' | 'name'>;
    customer?: Customer | null;
}

export interface StockMovement {
    id: number;
    product_id: number;
    user_id: number;
    type: 'in' | 'out' | 'adjustment';
    type_label: string;
    qty: number;
    stock_before: number;
    stock_after: number;
    reference_type: string | null;
    reference_id: number | null;
    note: string | null;
    created_at: string;
    product?: Pick<Product, 'id' | 'name' | 'sku' | 'unit' | 'stock'>;
    user?: Pick<User, 'id' | 'name'>;
}

export interface PaginatorLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginatorLink[];
}

export interface PageProps {
    auth: { user: User | null };
    flash: { success?: string | null; error?: string | null };
    app: { name: string };
    store: { name: string | null; tax_percent: number };
    [key: string]: unknown;
}
