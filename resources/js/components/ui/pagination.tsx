import { ChevronLeft, ChevronRight } from 'lucide-react';
import { router } from '@inertiajs/react';
import type { Paginated } from '@/types';
import { Button } from './button';

function cleanLabel(label: string): string {
    return label.replace(/&laquo;|&raquo;/g, '').replace(/Previous|Next/g, '').trim();
}

export function Pagination<T>({ paginator }: { paginator: Paginated<T> }) {
    if (paginator.last_page <= 1) {
        return null;
    }

    const pages = paginator.links.filter((link) => cleanLabel(link.label) !== '');
    const first = paginator.links[0]?.url;
    const last = paginator.links[paginator.links.length - 1]?.url;

    return (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row">
            <p className="text-xs text-slate-500">
                Menampilkan {paginator.from ?? 0}–{paginator.to ?? 0} dari {paginator.total} data
            </p>

            {/* Mobile: navigasi ringkas */}
            <div className="flex w-full items-center justify-between gap-2 sm:hidden">
                <Button variant="outline" size="sm" disabled={!first} onClick={() => first && router.get(first)}>
                    <ChevronLeft className="h-4 w-4" /> Sebelumnya
                </Button>
                <span className="text-xs font-medium text-slate-600">
                    {paginator.current_page} / {paginator.last_page}
                </span>
                <Button variant="outline" size="sm" disabled={!last} onClick={() => last && router.get(last)}>
                    Berikutnya <ChevronRight className="h-4 w-4" />
                </Button>
            </div>

            {/* Desktop: nomor halaman */}
            <div className="hidden items-center gap-1 sm:flex">
                <Button
                    variant="outline"
                    size="icon"
                    disabled={!first}
                    onClick={() => first && router.get(first)}
                    aria-label="Halaman sebelumnya"
                >
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                {pages.map((link, index) => (
                    <Button
                        key={`${link.label}-${index}`}
                        variant={link.active ? 'default' : 'outline'}
                        size="sm"
                        className="min-w-9"
                        disabled={!link.url}
                        onClick={() => link.url && link.url !== window.location.href && router.get(link.url)}
                    >
                        {cleanLabel(link.label)}
                    </Button>
                ))}
                <Button
                    variant="outline"
                    size="icon"
                    disabled={!last}
                    onClick={() => last && router.get(last)}
                    aria-label="Halaman berikutnya"
                >
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}
