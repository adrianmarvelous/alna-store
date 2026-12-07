import Dexie, { type Table } from 'dexie';

export interface CheckoutPayload {
    idempotency_key: string;
    customer_id: number | null;
    payment_method: 'cash' | 'qris' | 'debit' | 'credit';
    paid: number;
    discount: number;
    note: string;
    items: Array<{ product_id: number; qty: number; discount: number }>;
}

export interface PendingSale {
    id?: number;
    key: string;
    payload: CheckoutPayload;
    created_at: number;
    status: 'pending' | 'failed';
    error?: string;
}

class AlanaDatabase extends Dexie {
    pendingSales!: Table<PendingSale, number>;

    constructor() {
        super('alana-pos');
        this.version(1).stores({
            pendingSales: '++id, key, status, created_at',
        });
    }
}

export const offlineDb = new AlanaDatabase();