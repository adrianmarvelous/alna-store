import { useEffect, useState } from 'react';

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<(canInstall: boolean) => void>();

function notify(canInstall: boolean) {
    listeners.forEach((listener) => listener(canInstall));
}

export function initInstallPromptCapture(): void {
    if (typeof window === 'undefined') return;

    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        deferredPrompt = event as BeforeInstallPromptEvent;
        notify(true);
    });

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        notify(false);
    });
}

export function useInstallPrompt() {
    const [canInstall, setCanInstall] = useState(deferredPrompt !== null);

    useEffect(() => {
        listeners.add(setCanInstall);

        return () => {
            listeners.delete(setCanInstall);
        };
    }, []);

    const install = async (): Promise<boolean> => {
        if (!deferredPrompt) return false;

        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredPrompt = null;
        notify(false);

        return choice.outcome === 'accepted';
    };

    return { canInstall, install };
}
