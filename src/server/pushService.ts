import fs from 'fs';
import path from 'path';
import * as webpush from 'web-push';
import {
  getSupabaseAdminClient,
  getSupabaseClient,
  insertIntoSupabase,
  selectFromSupabase,
  upsertIntoSupabase,
} from './supabaseClient';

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
const STORAGE_BUCKET = 'company-docs';
const STORAGE_VAPID_PATH = '_system/vapid-keys.json';
const STORAGE_SUBS_PATH = '_system/push-subscriptions.json';

const subscriptionsMemory = new Map<string, StoredPushSubscription>();

let vapidPublicKey = process.env.VAPID_PUBLIC_KEY || '';
let vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || '';
let vapidInitPromise: Promise<void> | null = null;
let vapidReady = false;

async function readStorageJson<T>(filePath: string): Promise<T | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;
  try {
    const { data, error } = await admin.storage.from(STORAGE_BUCKET).download(filePath);
    if (error || !data) return null;
    const text = await data.text();
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function writeStorageJson(filePath: string, value: unknown): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;
  try {
    const buf = Buffer.from(JSON.stringify(value), 'utf8');
    await admin.storage.from(STORAGE_BUCKET).upload(filePath, buf, {
      contentType: 'application/json',
      upsert: true,
    });
  } catch {
    // Best-effort storage persistence
  }
}

async function loadVapidKeysAsync(): Promise<void> {
  if (vapidReady && vapidPublicKey && vapidPrivateKey) return;

  // 1. Environment variables (highest priority & fastest)
  if (!vapidPublicKey || !vapidPrivateKey) {
    vapidPublicKey = process.env.VAPID_PUBLIC_KEY || '';
    vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || '';
  }

  // 2. Local /tmp cache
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

  // 3. Supabase app_settings table (shared across all Vercel serverless instances)
  if (!vapidPublicKey || !vapidPrivateKey) {
    const admin = getSupabaseAdminClient();
    if (admin) {
      try {
        const { data } = await admin
          .from('app_settings')
          .select('value')
          .eq('key', 'vapid_keys')
          .single();
        if (data?.value?.publicKey && data?.value?.privateKey) {
          vapidPublicKey = data.value.publicKey;
          vapidPrivateKey = data.value.privateKey;
        }
      } catch {
        // Table may not exist yet; check Storage fallback below
      }
    }
  }

  // 4. Supabase Storage fallback (works even if app_settings SQL table wasn't created)
  if (!vapidPublicKey || !vapidPrivateKey) {
    const fromStorage = await readStorageJson<{ publicKey?: string; privateKey?: string }>(
      STORAGE_VAPID_PATH
    );
    if (fromStorage?.publicKey && fromStorage?.privateKey) {
      vapidPublicKey = fromStorage.publicKey;
      vapidPrivateKey = fromStorage.privateKey;
    }
  }

  // 5. Generate once and persist everywhere
  if (!vapidPublicKey || !vapidPrivateKey) {
    const generated = webpush.generateVAPIDKeys();
    vapidPublicKey = generated.publicKey;
    vapidPrivateKey = generated.privateKey;

    await Promise.all([
      upsertIntoSupabase(
        'app_settings',
        {
          key: 'vapid_keys',
          value: { publicKey: vapidPublicKey, privateKey: vapidPrivateKey },
          updated_at: new Date().toISOString(),
        },
        'key'
      ).catch(() => {}),
      writeStorageJson(STORAGE_VAPID_PATH, {
        publicKey: vapidPublicKey,
        privateKey: vapidPrivateKey,
      }),
    ]);
  }

  try {
    fs.writeFileSync(
      VAPID_FILE,
      JSON.stringify({ publicKey: vapidPublicKey, privateKey: vapidPrivateKey }, null, 2),
      'utf8'
    );
  } catch {
    // Ignore read-only fs
  }

  webpush.setVapidDetails('mailto:mbokojobs@gmail.com', vapidPublicKey, vapidPrivateKey);
  vapidReady = true;
}

export async function ensureVapidReady(): Promise<string> {
  if (!vapidInitPromise) {
    vapidInitPromise = loadVapidKeysAsync().catch((err) => {
      vapidInitPromise = null;
      throw err;
    });
  }
  await vapidInitPromise;
  return vapidPublicKey;
}

export function getPublicVapidKey(): string {
  return vapidPublicKey;
}

export function isVapidPersistent(): boolean {
  return Boolean(
    (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) || getSupabaseAdminClient()
  );
}

async function syncSubscriptionsToStorageFallback(): Promise<void> {
  const list = Array.from(subscriptionsMemory.values()).slice(0, 500);
  await writeStorageJson(STORAGE_SUBS_PATH, list);
}

export async function savePushSubscription(sub: StoredPushSubscription): Promise<void> {
  if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) return;
  await ensureVapidReady();
  subscriptionsMemory.set(sub.endpoint, sub);

  const supabase = getSupabaseClient();
  let savedToTable = false;
  if (supabase) {
    try {
      const { error } = await supabase.from('push_subscriptions').upsert(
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
      if (!error) savedToTable = true;
    } catch {
      const ins = await insertIntoSupabase('push_subscriptions', {
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth_key: sub.keys.auth,
        user_uid: sub.userUid || null,
        user_email: sub.userEmail || null,
        user_role: sub.userRole || 'candidat',
        created_at: sub.createdAt,
      });
      savedToTable = ins.ok;
    }
  }

  // Also mirror to Storage fallback if table isn't created yet
  if (!savedToTable) {
    const existing = (await readStorageJson<StoredPushSubscription[]>(STORAGE_SUBS_PATH)) || [];
    for (const item of existing) {
      if (item?.endpoint && !subscriptionsMemory.has(item.endpoint)) {
        subscriptionsMemory.set(item.endpoint, item);
      }
    }
    await syncSubscriptionsToStorageFallback();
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
  await syncSubscriptionsToStorageFallback();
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
  } else {
    const fromStorage = await readStorageJson<StoredPushSubscription[]>(STORAGE_SUBS_PATH);
    if (Array.isArray(fromStorage)) {
      for (const item of fromStorage) {
        if (item?.endpoint && item?.keys?.p256dh && item?.keys?.auth && !merged.has(item.endpoint)) {
          merged.set(item.endpoint, item);
        }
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
  await ensureVapidReady();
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
        if (statusCode === 404 || statusCode === 410 || statusCode === 403) {
          await removePushSubscription(sub.endpoint);
        }
      }
    })
  );

  return { sent, failed };
}
