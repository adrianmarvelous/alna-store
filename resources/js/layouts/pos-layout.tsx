import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, WifiOff } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useOnlineStatus } from '@/hooks/use-online-status';
import type { PageProps } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PosLayout({ children }: { children: ReactNode }) {
    const { auth, flash, store } = usePage<PageProps>().props;
    const online = useOnlineStatus();

    useEffect(() => {
        if (flash.success) toast.success(flash.success);
    }, [flash.success]);

    useEffect(() => {
        if (flash.error) toast.error(flash.error);
    }, [flash.error]);

    return (
        <div className="flex h-screen flex-col bg-slate-100">
            <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 pt-[env(safe-area-inset-top)] sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                    <Link href="/dashboard">
                        <Button variant="outline" size="sm">
                            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Dashboard</span>
                        </Button>
                    </Link>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{store.name ?? 'Alna & co'}</p>
                        <p className="truncate text-[11px] text-slate-500">Kasir: {auth.user?.name}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {online ? (
                        <Badge variant="success">Online</Badge>
                    ) : (
                        <Badge variant="warning">
                            <WifiOff className="h-3 w-3" /> Offline
                        </Badge>
                    )}
                </div>
            </header>
            <div className="page-enter min-h-0 flex-1">{children}</div>
        </div>
    );
}
