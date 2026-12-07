export function toNumber(value: number | string | null | undefined): number {
    if (value === null || value === undefined || value === '') {
        return 0;
    }

    const parsed = typeof value === 'number' ? value : Number(value);

    return Number.isFinite(parsed) ? parsed : 0;
}

export function formatRupiah(value: number | string | null | undefined, withPrefix = true): string {
    const formatted = new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 0,
        minimumFractionDigits: 0,
    }).format(Math.round(toNumber(value)));

    return withPrefix ? `Rp ${formatted}` : formatted;
}

export function formatNumber(value: number | string | null | undefined): string {
    return new Intl.NumberFormat('id-ID').format(toNumber(value));
}

export function formatDate(value: string | Date | null | undefined): string {
    if (!value) return '-';

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(value));
}

export function formatDateTime(value: string | Date | null | undefined): string {
    if (!value) return '-';

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(value));
}

export function formatTime(value: string | Date | null | undefined): string {
    if (!value) return '-';

    return new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(value));
}

export function todayInputValue(): string {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    const local = new Date(now.getTime() - offset * 60_000);

    return local.toISOString().slice(0, 10);
}

export function paymentLabel(method: string): string {
    return (
        {
            cash: 'Tunai',
            qris: 'QRIS',
            debit: 'Kartu Debit',
            credit: 'Kartu Kredit',
        }[method] ?? method
    );
}
