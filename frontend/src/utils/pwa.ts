export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type Listener = () => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let waitingWorker: ServiceWorker | null = null;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function subscribePwaState(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const pwaParam = params.get('pwa');
    if (pwaParam === '0') {
      sessionStorage.removeItem('dc_pwa_mode');
      return false;
    }
    if (pwaParam === '1') {
      sessionStorage.setItem('dc_pwa_mode', '1');
      return true;
    }
    if (sessionStorage.getItem('dc_pwa_mode') === '1') {
      return true;
    }
  } catch {
    // ignore storage errors
  }
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function canInstallPwa(): boolean {
  return !isStandalonePwa() && (deferredPrompt !== null || isIosDevice());
}

export function hasPendingPwaUpdate(): boolean {
  return waitingWorker !== null;
}

export async function promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'ios_manual' | 'unavailable'> {
  if (deferredPrompt) {
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    deferredPrompt = null;
    notify();
    return choice.outcome;
  }
  if (isIosDevice() && !isStandalonePwa()) {
    return 'ios_manual';
  }
  return 'unavailable';
}

export function applyPwaUpdate(): void {
  if (!waitingWorker) return;
  waitingWorker.postMessage({ type: 'SKIP_WAITING' });
}

export function initPwa(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          if (registration.waiting) {
            waitingWorker = registration.waiting;
            notify();
          }

          registration.addEventListener('updatefound', () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                waitingWorker = installing;
                notify();
              }
            });
          });
        })
        .catch(() => {
          // Service worker registration failed silently; web app continues normally
        });

      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    });
  }
}
