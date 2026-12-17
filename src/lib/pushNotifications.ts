export type PushStatus =
  | 'unsupported'
  | 'default'
  | 'granted'
  | 'denied'
  | 'subscribed';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function uint8ArraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'Notification' in window &&
    'PushManager' in window
  );
}

async function ensureServiceWorkerRegistration(
  timeoutMs = 7000
): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    let reg = await navigator.serviceWorker.getRegistration();
    if (!reg) {
      reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
    }

    const readyReg = await Promise.race<ServiceWorkerRegistration | null>([
      navigator.serviceWorker.ready,
      new Promise<ServiceWorkerRegistration | null>((resolve) =>
        setTimeout(() => resolve(reg || null), timeoutMs)
      ),
    ]);

    return readyReg || reg || null;
  } catch {
    return null;
  }
}

export async function getCurrentPushStatus(): Promise<PushStatus> {
  if (!isPushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) {
      const existing = await registration.pushManager.getSubscription();
      if (existing) return 'subscribed';
    }
  } catch {
    // Ignore registration check failures
  }

  return Notification.permission === 'granted' ? 'granted' : 'default';
}

export async function getCurrentBrowserPushSubscription(): Promise<PushSubscriptionJSON | null> {
  if (!isPushSupported()) return null;
  try {
    const registration = await ensureServiceWorkerRegistration(3500);
    if (!registration) return null;
    const sub = await registration.pushManager.getSubscription();
    return sub ? sub.toJSON() : null;
  } catch {
    return null;
  }
}

export interface LocalPushDiagnostics {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  serviceWorkerActive: boolean;
  serviceWorkerScript: string | null;
  hasSubscription: boolean;
  endpointHost: string | null;
  vapidKeyMatchesServer: boolean | null;
}

export async function inspectLocalPushEnvironment(): Promise<LocalPushDiagnostics> {
  if (!isPushSupported()) {
    return {
      supported: false,
      permission: 'unsupported',
      serviceWorkerActive: false,
      serviceWorkerScript: null,
      hasSubscription: false,
      endpointHost: null,
      vapidKeyMatchesServer: null,
    };
  }

  const permission = Notification.permission;
  let serviceWorkerActive = false;
  let serviceWorkerScript: string | null = null;
  let hasSubscription = false;
  let endpointHost: string | null = null;
  let vapidKeyMatchesServer: boolean | null = null;

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) {
      serviceWorkerActive = Boolean(registration.active);
      serviceWorkerScript = registration.active?.scriptURL || null;
      const sub = await registration.pushManager.getSubscription();
      if (sub) {
        hasSubscription = true;
        try {
          endpointHost = new URL(sub.endpoint).hostname;
        } catch {
          endpointHost = 'endpoint';
        }

        const keyRes = await fetch('/api/push/vapid-public-key').catch(() => null);
        const keyData = keyRes ? await keyRes.json().catch(() => null) : null;
        if (keyRes?.ok && keyData?.publicKey && sub.options?.applicationServerKey) {
          const expected = urlBase64ToUint8Array(keyData.publicKey);
          const actual = new Uint8Array(sub.options.applicationServerKey);
          vapidKeyMatchesServer = uint8ArraysEqual(actual, expected);
        }
      }
    }
  } catch {
    // Keep safe defaults
  }

  return {
    supported: true,
    permission,
    serviceWorkerActive,
    serviceWorkerScript,
    hasSubscription,
    endpointHost,
    vapidKeyMatchesServer,
  };
}

export async function subscribeToSystemPush(options: {
  idToken?: string | null;
  role?: string;
  userUid?: string | null;
  userEmail?: string | null;
}): Promise<{ ok: boolean; status: PushStatus; message: string }> {
  if (!isPushSupported()) {
    return {
      ok: false,
      status: 'unsupported',
      message: 'Les notifications système ne sont pas supportées sur ce navigateur.',
    };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        ok: false,
        status: permission === 'denied' ? 'denied' : 'default',
        message:
          permission === 'denied'
            ? 'Notifications bloquées dans les paramètres du navigateur. Autorisez-les via le cadenas dans la barre d’adresse.'
            : 'Autorisation de notification annulée.',
      };
    }

    const registration = await ensureServiceWorkerRegistration(7000);
    if (!registration) {
      await showInstantLocalNotification(
        'Mboko Jobs — Alertes Activées',
        'Vous recevrez les alertes en direct dès leur publication.'
      );
      return {
        ok: true,
        status: 'granted',
        message: 'Alertes navigateur activées (mode direct).',
      };
    }

    const keyRes = await fetch('/api/push/vapid-public-key').catch(() => null);
    const keyData = keyRes ? await keyRes.json().catch(() => null) : null;

    if (!keyRes?.ok || !keyData?.publicKey) {
      await showInstantLocalNotification(
        'Mboko Jobs — Alertes Activées',
        'Vous recevrez les nouvelles offres et alertes en temps réel.'
      );
      return {
        ok: true,
        status: 'granted',
        message: 'Alertes navigateur activées en mode temps réel.',
      };
    }

    const expectedKeyBytes = urlBase64ToUint8Array(keyData.publicKey);
    let subscription = await registration.pushManager.getSubscription();

    // Auto-heal stale subscriptions if server VAPID public key rotated
    if (subscription) {
      const existingKeyBuf = subscription.options?.applicationServerKey;
      if (existingKeyBuf) {
        const existingBytes = new Uint8Array(existingKeyBuf);
        if (!uint8ArraysEqual(existingBytes, expectedKeyBytes)) {
          await subscription.unsubscribe().catch(() => {});
          subscription = null;
        }
      }
    }

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: expectedKeyBytes.buffer as ArrayBuffer,
      });
    }

    const subJson = subscription.toJSON();
    const resolvedRole =
      options.role === 'superadmin' || options.role === 'entreprise' ? options.role : 'candidat';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (options.idToken) {
      headers.Authorization = `Bearer ${options.idToken}`;
    }

    const saveRes = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subscription: subJson,
        role: resolvedRole,
      }),
    }).catch(() => null);

    if (!saveRes?.ok) {
      throw new Error("Impossible d'enregistrer votre abonnement Push sur le serveur.");
    }

    await registration.showNotification('Mboko Jobs — Alertes Activées', {
      body: 'Vous recevrez les nouvelles offres, validations et alertes directement en haut de votre écran.',
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'mboko-push-welcome',
      data: { url: '/#/annonces-concours' },
    });

    return {
      ok: true,
      status: 'subscribed',
      message: 'Notifications mobiles et bureau activées avec succès.',
    };
  } catch (err: any) {
    console.warn('Push subscription error:', err);
    return {
      ok: false,
      status: Notification.permission === 'granted' ? 'granted' : 'default',
      message: err?.message || "Impossible d'activer les notifications sur cet appareil.",
    };
  }
}

export async function unsubscribeFromSystemPush(): Promise<void> {
  if (!isPushSupported()) return;
  try {
    const registration = await ensureServiceWorkerRegistration(4000);
    if (!registration) return;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      const endpoint = subscription.endpoint;
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint }),
      }).catch(() => {});
      await subscription.unsubscribe();
    }
  } catch {
    // Ignore unsubscribe errors
  }
}

export async function showInstantLocalNotification(
  title: string,
  body: string,
  url = '/#/annonces-concours'
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    const registration = await ensureServiceWorkerRegistration(2500);
    if (registration) {
      await registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: `mboko-local-${Date.now()}`,
        data: { url },
      });
      return true;
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}
