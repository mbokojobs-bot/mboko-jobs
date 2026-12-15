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

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'Notification' in window &&
    'PushManager' in window
  );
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

export async function subscribeToSystemPush(options: {
  idToken?: string | null;
  role?: string;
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
            ? 'Notifications bloquées dans les paramètres du navigateur.'
            : 'Autorisation de notification annulée.',
      };
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      const keyRes = await fetch('/api/push/vapid-public-key');
      const keyData = await keyRes.json().catch(() => null);
      if (!keyRes.ok || !keyData?.publicKey) {
        return {
          ok: false,
          status: 'granted',
          message: 'Clé serveur Web Push indisponible.',
        };
      }

      const applicationServerKey = urlBase64ToUint8Array(keyData.publicKey);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey.buffer as ArrayBuffer,
      });
    }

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
        subscription: subscription.toJSON(),
        role: options.role || 'candidat',
      }),
    });

    if (!saveRes.ok) {
      throw new Error('Impossible de sauvegarder votre abonnement notification.');
    }

    // Immediate system confirmation notification (visible in OS tray / mobile status bar)
    await registration.showNotification('Mboko Jobs — Alertes Activées', {
      body: 'Vous recevrez les nouvelles offres et validations directement en haut de votre écran.',
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'mboko-push-welcome',
    });

    return {
      ok: true,
      status: 'subscribed',
      message: 'Notifications mobiles et bureau activées.',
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
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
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
): Promise<void> {
  if (!isPushSupported() || Notification.permission !== 'granted') return;
  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `mboko-local-${Date.now()}`,
      data: { url },
    });
  } catch {
    // Ignore fallback display error
  }
}
