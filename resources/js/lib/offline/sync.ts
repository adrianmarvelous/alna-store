import { offlineDb, type CheckoutPayload } from './db';

export type { CheckoutPayload } from './db';

export function csrfToken(): string {
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
}

export async function queueSale(payload: CheckoutPayload): Promise<void> {
    await offlineDb.pendingSales.add({
        key: payload.idempotency_key,
        payload,
        created_at: Date.now(),
        status: 'pending',
    });
}

export async function pendingSalesCount(): Promise<number> {
    return offlineDb.pendingSales.where('status').anyOf('pending', 'failed').count();
}

export async function syncPendingSales(): Promise<{ synced: number; failed: number }> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return { synced: 0, failed: 0 };
    }

    const rows = await offlineDb.pendingSales.where('status').anyOf('pending', 'failed').toArray();
    let synced = 0;
    let failed = 0;
    let authError = false;

    for (const row of rows) {
        try {
            const response = await fetch('/pos/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken(),
                },
                body: JSON.stringify(row.payload),
            });

            if (response.ok) {
                if (row.id !== undefined) await offlineDb.pendingSales.delete(row.id);
                synced += 1;
                continue;
            }

            if (response.status === 401 || response.status === 419) {
                authError = true;
                break;
            }

            const body = (await response.json().catch(() => ({}))) as {
                message?: string;
                errors?: Record<string, string[]>;
            };
            const validationMessage = Object.values(body.errors ?? {})
                .flat()
                .join(', ');
            const message = body.message || validationMessage || `HTTP ${response.status}`;

            if (row.id !== undefined) {
                await offlineDb.pendingSales.update(row.id, { status: 'failed', error: String(message) });
            }
            failed += 1;
        } catch {
            break;
        }
    }

    if (authError) {
        window.dispatchEvent(new CustomEvent('alana:sync-auth-error'));
    }

    if (synced > 0) {
        window.dispatchEvent(new CustomEvent('alana:synced', { detail: { synced, failed } }));
    }

    return { synced, failed };
}

export function initOfflineSync(): void {
    if (typeof window === 'undefined') return;

    const run = () => {
        void syncPendingSales();
    };

    window.addEventListener('online', run);
    window.addEventListener('load', run);
    window.setInterval(run, 60_000);
}