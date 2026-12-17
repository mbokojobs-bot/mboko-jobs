import fs from 'fs';
import path from 'path';
import * as webpush from 'web-push';
import { getSupabaseClient, insertIntoSupabase, selectFromSupabase } from './supabaseClient';

export interface StoredPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userUid?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  createdAt: string;
}

const VAPID_FILE = process.env.VERCEL
  ? path.join('/tmp', '.vapid-keys.json')
  : path.join(process.cwd(), '.vapid-keys.json');
const subscriptionsMemory = new Map<string, StoredPushSubscription>();

let vapidPublicKey = process.env.VAPID_PUBLIC_KEY || '';
let vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || '';

function initVapidKeys() {
  if (!vapidPublicKey || !vapidPrivateKey) {
    try {
      if (fs.existsSync(VAPID_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf8'));
        if (parsed.publicKey && parsed.privateKey) {
          vapidPublicKey = parsed.publicKey;
          vapidPrivateKey = parsed.privateKey;
        }
      }
    } catch {
      // Ignore corrupt cache
    }
  }

  if (!vapidPublicKey || !vapidPrivateKey) {
    const generated = webpush.generateVAPIDKeys();
    vapidPublicKey = generated.publicKey;
    vapidPrivateKey = generated.privateKey;
    try {
      fs.writeFileSync(
        VAPID_FILE,
        JSON.stringify({ publicKey: vapidPublicKey, privateKey: vapidPrivateKey }, null, 2),
        'utf8'
      );
    } catch {
      // Read-only fs fallback uses in-memory keys
    }
  }

  webpush.setVapidDetails(
    'mailto:mbokojobs@gmail.com',
    vapidPublicKey,
    vapidPrivateKey
  );
}

initVapidKeys();

export function getPublicVapidKey(): string {
  return vapidPublicKey;
}

export function isVapidPersistent(): boolean {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export async function savePushSubscription(sub: StoredPushSubscription): Promise<void> {
  if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) return;
  subscriptionsMemory.set(sub.endpoint, sub);

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      await supabase.from('push_subscriptions').upsert(
        {
          endpoint: sub.endpoint,
          p256dh: sub.keys.p256dh,
          auth_key: sub.keys.auth,
          user_uid: sub.userUid || null,
          user_email: sub.userEmail || null,
          user_role: sub.userRole || 'candidat',
          created_at: sub.createdAt,
        },
        { onConflict: 'endpoint' }
      );
    } catch {
      await insertIntoSupabase('push_subscriptions', {
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth_key: sub.keys.auth,
        user_uid: sub.userUid || null,
        user_email: sub.userEmail || null,
        user_role: sub.userRole || 'candidat',
        created_at: sub.createdAt,
      });
    }
  }
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  subscriptionsMemory.delete(endpoint);
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);
    } catch {
      // Ignore cleanup errors
    }
  }
}

async function getAllSubscriptions(
  extraSubscriptions?: StoredPushSubscription[]
): Promise<StoredPushSubscription[]> {
  const merged = new Map<string, StoredPushSubscription>(subscriptionsMemory);

  if (Array.isArray(extraSubscriptions)) {
    for (const sub of extraSubscriptions) {
      if (sub?.endpoint && sub?.keys?.p256dh && sub?.keys?.auth && !merged.has(sub.endpoint)) {
        merged.set(sub.endpoint, sub);
      }
    }
  }

  const dbRes = await selectFromSupabase<any>('push_subscriptions', 'created_at', 500);
  if (dbRes.ok && Array.isArray(dbRes.data)) {
    for (const row of dbRes.data) {
      if (row.endpoint && row.p256dh && row.auth_key && !merged.has(row.endpoint)) {
        merged.set(row.endpoint, {
          endpoint: row.endpoint,
          keys: { p256dh: row.p256dh, auth: row.auth_key },
          userUid: row.user_uid,
          userEmail: row.user_email,
          userRole: row.user_role,
          createdAt: row.created_at,
        });
      }
    }
  }
  return Array.from(merged.values());
}

export async function getSubscriptionCount(): Promise<number> {
  const subs = await getAllSubscriptions();
  return subs.length;
}

export interface PushBroadcastInput {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  targetUid?: string;
  targetEmail?: string;
  targetRole?: string;
  extraSubscriptions?: StoredPushSubscription[];
}

export async function sendPushBroadcast(
  input: PushBroadcastInput
): Promise<{ sent: number; failed: number }> {
  const allSubs = await getAllSubscriptions(input.extraSubscriptions);
  const targets = allSubs.filter((sub) => {
    if (input.targetUid) return sub.userUid === input.targetUid;
    if (input.targetEmail) {
      return (sub.userEmail || '').toLowerCase() === input.targetEmail.toLowerCase();
    }
    if (input.targetRole) return sub.userRole === input.targetRole;
    return true;
  });

  const payload = JSON.stringify({
    title: input.title,
    body: input.body,
    url: input.url || '/#/annonces-concours',
    tag: input.tag || `mboko-${Date.now()}`,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    timestamp: Date.now(),
  });

  let sent = 0;
  let failed = 0;

  await Promise.all(
    targets.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          payload,
          { TTL: 86400 }
        );
        sent += 1;
      } catch (err: any) {
        failed += 1;
        const statusCode = err?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await removePushSubscription(sub.endpoint);
        }
      }
    })
  );

  return { sent, failed };
}
