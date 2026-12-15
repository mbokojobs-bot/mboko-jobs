import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { StaleWhileRevalidate, NetworkFirst } from 'workbox-strategies';

interface SWNotificationOptions extends NotificationOptions {
  vibrate?: number[];
  timestamp?: number;
}

interface SWWindowClient {
  url: string;
  focused?: boolean;
  focus?: () => Promise<SWWindowClient>;
  navigate?: (url: string) => Promise<SWWindowClient>;
}

interface SWGlobalScope {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  registration: ServiceWorkerRegistration & {
    showNotification: (title: string, options?: SWNotificationOptions) => Promise<void>;
  };
  clients: {
    matchAll: (options?: { type?: string; includeUncontrolled?: boolean }) => Promise<SWWindowClient[]>;
    openWindow: (url: string) => Promise<SWWindowClient | null>;
  };
  skipWaiting: () => Promise<void>;
  addEventListener: (type: string, listener: (event: any) => void) => void;
}

declare const self: SWGlobalScope;

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);

// Cache public images & static assets smoothly
registerRoute(
  ({ request }) => request.destination === 'image' || request.destination === 'font',
  new StaleWhileRevalidate({
    cacheName: 'mboko-media-cache',
  })
);

// Cache API GET responses softly for offline fallback
registerRoute(
  ({ url, request }) => request.method === 'GET' && url.pathname.startsWith('/api/opportunities'),
  new NetworkFirst({
    cacheName: 'mboko-api-cache',
    networkTimeoutSeconds: 4,
  })
);

self.addEventListener('install', () => {
  self.skipWaiting();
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
  const options: SWNotificationOptions = {
    body: payload.body || 'Nouvelle opportunité disponible sur Mboko Jobs.',
    icon: payload.icon || '/pwa-192x192.png',
    badge: payload.badge || '/pwa-192x192.png',
    tag: payload.tag || `mboko-notif-${Date.now()}`,
    vibrate: [200, 100, 200],
    timestamp: payload.timestamp || Date.now(),
    data: {
      url: payload.url || '/#/annonces-concours',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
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
