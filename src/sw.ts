import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst } from 'workbox-strategies';

const MEDIA_CACHE_NAME = 'mboko-media-cache-v3';
const API_CACHE_NAME = 'mboko-api-cache-v3';
const ACTIVE_RUNTIME_CACHES = new Set([MEDIA_CACHE_NAME, API_CACHE_NAME]);

interface SWNotificationOptions extends NotificationOptions {
  vibrate?: number[];
  timestamp?: number;
  renotify?: boolean;
}

interface SWWindowClient {
  url: string;
  focused?: boolean;
  focus?: () => Promise<SWWindowClient>;
  navigate?: (url: string) => Promise<SWWindowClient>;
  postMessage?: (message: unknown) => void;
}

interface SWGlobalScope {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  registration: ServiceWorkerRegistration & {
    showNotification: (title: string, options?: SWNotificationOptions) => Promise<void>;
  };
  clients: {
    matchAll: (options?: { type?: string; includeUncontrolled?: boolean }) => Promise<SWWindowClient[]>;
    openWindow: (url: string) => Promise<SWWindowClient | null>;
    claim: () => Promise<void>;
  };
  skipWaiting: () => Promise<void>;
  addEventListener: (type: string, listener: (event: any) => void) => void;
}

declare const self: SWGlobalScope;

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);

// Serve optimized WebP/JPG images & fonts instantaneously from CacheFirst
registerRoute(
  ({ request }) => request.destination === 'image' || request.destination === 'font',
  new CacheFirst({
    cacheName: MEDIA_CACHE_NAME,
  })
);

// Cache API GET responses softly for offline fallback
registerRoute(
  ({ url, request }) => request.method === 'GET' && url.pathname.startsWith('/api/opportunities'),
  new NetworkFirst({
    cacheName: API_CACHE_NAME,
    networkTimeoutSeconds: 4,
  })
);

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event: any) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          const isWorkboxPrecache = key.startsWith('workbox-precache-');
          if (!isWorkboxPrecache && !ACTIVE_RUNTIME_CACHES.has(key)) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('push', (event: any) => {
  let payload: {
    title?: string;
    body?: string;
    url?: string;
    tag?: string;
    icon?: string;
    badge?: string;
    timestamp?: number;
  } = {};

  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const title = payload.title || 'Mboko Jobs Cameroun';
  const body = payload.body || 'Nouvelle opportunité disponible sur Mboko Jobs.';
  const url = payload.url || '/#/annonces-concours';
  const options: SWNotificationOptions = {
    body,
    icon: payload.icon || '/pwa-192x192.png',
    badge: payload.badge || '/pwa-192x192.png',
    tag: payload.tag || `mboko-notif-${Date.now()}`,
    renotify: true,
    silent: false,
    vibrate: [200, 100, 200],
    timestamp: payload.timestamp || Date.now(),
    data: { url },
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((clientList) => {
          for (const client of clientList) {
            client.postMessage?.({
              type: 'MBOKO_PUSH_RECEIVED',
              payload: { title, body, url, receivedAt: new Date().toISOString() },
            });
          }
        })
        .catch(() => {}),
    ])
  );
});

self.addEventListener('notificationclick', (event: any) => {
  event.notification?.close();
  const targetUrl: string = event.notification?.data?.url || '/#/annonces-concours';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client && client.focus) {
          if (client.navigate) {
            client.navigate(targetUrl).catch(() => {});
          }
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
