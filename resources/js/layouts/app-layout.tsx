import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Boxes,
    ChevronDown,
    Download,
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    ReceiptText,
    Settings,
    ShoppingCart,
    Tags,
    UserCog,
    Users,
    WifiOff,
    X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useInstallPrompt } from '@/hooks/use-install-prompt';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { cn } from '@/lib/utils';
import type { PageProps } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface NavItem {
    label: string;
    href: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
}

const navItems: NavItem[] = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Kasir', href: '/pos', icon: ShoppingCart },
    { label: 'Transaksi', href: '/sales', icon: ReceiptText },
    { label: 'Produk', href: '/products', icon: Package },
    { label: 'Kategori', href: '/categories', icon: Tags, adminOnly: true },
    { label: 'Pelanggan', href: '/customers', icon: Users, adminOnly: true },
    { label: 'Stok', href: '/stock-movements', icon: Boxes, adminOnly: true },
    { label: 'Laporan', href: '/reports/sales', icon: BarChart3, adminOnly: true },
    { label: 'Pengguna', href: '/users', icon: UserCog, adminOnly: true },
    { label: 'Pengaturan', href: '/settings', icon: Settings, adminOnly: true },
];

export default function AppLayout({ children, title }: { children: ReactNode; title?: string }) {
    const page = usePage<PageProps>();
    const { auth, flash, store } = page.props;
    const user = auth.user;
    const isAdmin = user?.role === 'admin';
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const online = useOnlineStatus();
    const { canInstall, install } = useInstallPrompt();
    const currentUrl = page.url;

    useEffect(() => {
        if (flash.success) toast.success(flash.success);
    }, [flash.success]);

    useEffect(() => {
        if (flash.error) toast.error(flash.error);
    }, [flash.error]);

    useEffect(() => {
        setSidebarOpen(false);
    }, [currentUrl]);

    const items = navItems.filter((item) => !item.adminOnly || isAdmin);

    const nav = (
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3 scrollbar-thin">
            {items.map((item) => {
                const active = currentUrl === item.href || currentUrl.startsWith(item.href + '/');
                const Icon = item.icon;

                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                            active
                                ? 'bg-brand-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                        )}
                    >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                    </Link>
                );
            })}
        </nav>
    );

    return (
        <div className="flex min-h-screen bg-slate-50">
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
                <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
                        A
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">ALNA & CO</p>
                        <p className="truncate text-xs text-slate-500">{store.name ?? 'Toko'}</p>
                    </div>
                </div>
                {nav}
                <div className="border-t border-slate-100 p-3">
                    <div className="rounded-lg bg-slate-50 p-3">
                        <p className="truncate text-sm font-medium text-slate-800">{user?.name}</p>
                        <p className="text-xs capitalize text-slate-500">{user?.role}</p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 w-full"
                            onClick={() => router.post('/logout')}
                        >
                            <LogOut className="h-3.5 w-3.5" /> Keluar
                        </Button>
                    </div>
                </div>
            </aside>

            {sidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <div
                        className="animate-fade-in absolute inset-0 bg-slate-900/50"
                        onClick={() => setSidebarOpen(false)}
                        aria-hidden
                    />
                    <div className="animate-slide-in-right relative flex h-full w-72 max-w-[85%] flex-col bg-white shadow-xl">
                        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
                            <span className="text-sm font-semibold text-slate-900">ALNA & CO</span>
                            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} aria-label="Tutup menu">
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                        {nav}
                        <div className="border-t border-slate-100 p-3">
                            <Button variant="outline" className="w-full" onClick={() => router.post('/logout')}>
                                <LogOut className="h-4 w-4" /> Keluar
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="lg:hidden"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Buka menu"
                        >
                            <Menu className="h-5 w-5" />
                        </Button>
                        <h2 className="truncate text-sm font-semibold text-slate-700">{title ?? ''}</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        {!online && (
                            <Badge variant="warning">
                                <WifiOff className="h-3 w-3" /> Offline
                            </Badge>
                        )}
                        {canInstall && (
                            <Button variant="outline" size="sm" onClick={() => void install()}>
                                <Download className="h-4 w-4" /> <span className="hidden sm:inline">Install</span>
                            </Button>
                        )}
                        <Link href="/pos">
                            <Button size="sm">
                                <ShoppingCart className="h-4 w-4" /> Kasir
                            </Button>
                        </Link>
                        <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 sm:flex">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                                {user?.name?.charAt(0).toUpperCase()}
                            </div>
                            <div className="leading-tight">
                                <p className="max-w-[10rem] truncate text-xs font-medium text-slate-800">{user?.name}</p>
                                <p className="text-[11px] capitalize text-slate-500">{user?.role}</p>
                            </div>
                            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                        </div>
                    </div>
                </header>

                <main key={page.component} className="page-enter flex-1 p-4 sm:p-6">{children}</main>
            </div>
        </div>
    );
}
