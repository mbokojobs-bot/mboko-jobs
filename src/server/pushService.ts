import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import * as webpush from 'web-push';
import {
  getSupabaseAdminClient,
  getSupabaseClient,
  hasSupabaseAdminKey,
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
  storageSource?: 'supabase-sql' | 'supabase-storage' | 'memory';
}

export interface SanitizedPushSubscriber {
  id: string;
  provider: string;
  endpointHost: string;
  userUid: string | null;
  userEmail: string | null;
  userRole: string;
  createdAt: string;
  storageSource: 'supabase-sql' | 'supabase-storage' | 'memory';
}

export interface PushDeliveryResultItem {
  subscriberId: string;
  provider: string;
  endpointHost: string;
  userEmail: string | null;
  userRole: string;
  ok: boolean;
  statusCode: number | null;
  durationMs: number;
  errorMessage?: string;
  pruned?: boolean;
}

export interface PushDiagnosticsSnapshot {
  checkedAt: string;
  vapidReady: boolean;
  vapidPersistent: boolean;
  vapidSource: 'env' | 'supabase-sql' | 'supabase-storage' | 'tmp-cache' | 'generated';
  vapidPublicKeyPreview: string;
  supabaseAdminConfigured: boolean;
  supabaseTableReady: boolean;
  supabaseTableError: string | null;
  counts: {
    total: number;
    supabaseSql: number;
    supabaseStorage: number;
    memory: number;
    byRole: {
      candidat: number;
      entreprise: number;
      superadmin: number;
    };
  };
  subscribers: SanitizedPushSubscriber[];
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
let vapidSource: PushDiagnosticsSnapshot['vapidSource'] =
  process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY ? 'env' : 'generated';
let vapidInitPromise: Promise<void> | null = null;
let vapidReady = false;

export function hashEndpoint(endpoint: string): string {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 16);
}

function detectPushProvider(endpoint: string): { provider: string; host: string } {
  try {
    const parsed = new URL(endpoint);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('fcm.googleapis.com') || host.includes('android.googleapis.com')) {
      return { provider: 'Chrome / Android (FCM)', host };
    }
    if (host.includes('push.services.mozilla.com')) {
      return { provider: 'Firefox (Mozilla)', host };
    }
    if (host.includes('push.apple.com')) {
      return { provider: 'Safari / iOS (APNs)', host };
    }
    if (host.includes('notify.windows.com')) {
      return { provider: 'Edge / Windows (WNS)', host };
    }
    return { provider: 'Web Push Standard', host };
  } catch {
    return { provider: 'Web Push', host: 'endpoint-inconnu' };
  }
}

function sanitizeSubscriber(sub: StoredPushSubscription): SanitizedPushSubscriber {
  const { provider, host } = detectPushProvider(sub.endpoint);
  return {
    id: hashEndpoint(sub.endpoint),
    provider,
    endpointHost: host,
    userUid: sub.userUid || null,
    userEmail: sub.userEmail || null,
    userRole: sub.userRole || 'candidat',
    createdAt: sub.createdAt,
    storageSource: sub.storageSource || 'memory',
  };
}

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
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
      vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
      vapidSource = 'env';
    }
  }

  // 2. Local /tmp cache
  if (!vapidPublicKey || !vapidPrivateKey) {
    try {
      if (fs.existsSync(VAPID_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf8'));
        if (parsed.publicKey && parsed.privateKey) {
          vapidPublicKey = parsed.publicKey;
          vapidPrivateKey = parsed.privateKey;
          vapidSource = 'tmp-cache';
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
          vapidSource = 'supabase-sql';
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
      vapidSource = 'supabase-storage';
    }
  }

  // 5. Generate once and persist everywhere
  if (!vapidPublicKey || !vapidPrivateKey) {
    const generated = webpush.generateVAPIDKeys();
    vapidPublicKey = generated.publicKey;
    vapidPrivateKey = generated.privateKey;
    vapidSource = 'generated';

    const [tableRes] = await Promise.all([
      upsertIntoSupabase(
        'app_settings',
        {
          key: 'vapid_keys',
          value: { publicKey: vapidPublicKey, privateKey: vapidPrivateKey },
          updated_at: new Date().toISOString(),
        },
        'key'
      ).catch(() => ({ ok: false })),
      writeStorageJson(STORAGE_VAPID_PATH, {
        publicKey: vapidPublicKey,
        privateKey: vapidPrivateKey,
      }),
    ]);

    if (tableRes?.ok) {
      vapidSource = 'supabase-sql';
    } else if (getSupabaseAdminClient()) {
      vapidSource = 'supabase-storage';
    }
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
    (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) ||
      vapidSource === 'supabase-sql' ||
      vapidSource === 'supabase-storage' ||
      getSupabaseAdminClient()
  );
}

async function syncSubscriptionsToStorageFallback(): Promise<void> {
  const list = Array.from(subscriptionsMemory.values()).slice(0, 500);
  await writeStorageJson(STORAGE_SUBS_PATH, list);
}

export async function savePushSubscription(sub: StoredPushSubscription): Promise<void> {
  if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) return;
  await ensureVapidReady();
  subscriptionsMemory.set(sub.endpoint, { ...sub, storageSource: 'memory' });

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
      if (!error) {
        savedToTable = true;
        subscriptionsMemory.set(sub.endpoint, { ...sub, storageSource: 'supabase-sql' });
      }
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
      if (savedToTable) {
        subscriptionsMemory.set(sub.endpoint, { ...sub, storageSource: 'supabase-sql' });
      }
    }
  }

  // Also mirror to Storage fallback if table isn't created yet
  if (!savedToTable) {
    const existing = (await readStorageJson<StoredPushSubscription[]>(STORAGE_SUBS_PATH)) || [];
    for (const item of existing) {
      if (item?.endpoint && !subscriptionsMemory.has(item.endpoint)) {
        subscriptionsMemory.set(item.endpoint, { ...item, storageSource: 'supabase-storage' });
      }
    }
    if (getSupabaseAdminClient()) {
      subscriptionsMemory.set(sub.endpoint, { ...sub, storageSource: 'supabase-storage' });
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

export async function removePushSubscriptionById(subscriberId: string): Promise<boolean> {
  const all = await getAllSubscriptions();
  const match = all.find((sub) => hashEndpoint(sub.endpoint) === subscriberId);
  if (!match) return false;
  await removePushSubscription(match.endpoint);
  return true;
}

async function getAllSubscriptionsWithMeta(extraSubscriptions?: StoredPushSubscription[]): Promise<{
  list: StoredPushSubscription[];
  supabaseTableReady: boolean;
  supabaseTableError: string | null;
  sqlCount: number;
  storageCount: number;
  memoryCount: number;
}> {
  const merged = new Map<string, StoredPushSubscription>();
  let sqlCount = 0;
  let storageCount = 0;
  let memoryCount = 0;

  // 1. Live Supabase SQL `push_subscriptions` table (authoritative when available)
  const dbRes = await selectFromSupabase<any>('push_subscriptions', 'created_at', 500);
  const supabaseTableReady = dbRes.ok;
  const supabaseTableError = dbRes.ok ? null : dbRes.error || null;

  if (dbRes.ok && Array.isArray(dbRes.data)) {
    for (const row of dbRes.data) {
      if (row.endpoint && row.p256dh && row.auth_key) {
        sqlCount += 1;
        merged.set(row.endpoint, {
          endpoint: row.endpoint,
          keys: { p256dh: row.p256dh, auth: row.auth_key },
          userUid: row.user_uid,
          userEmail: row.user_email,
          userRole: row.user_role || 'candidat',
          createdAt: row.created_at || new Date().toISOString(),
          storageSource: 'supabase-sql',
        });
      }
    }
  } else {
    // 2. Supabase Storage fallback
    const fromStorage = await readStorageJson<StoredPushSubscription[]>(STORAGE_SUBS_PATH);
    if (Array.isArray(fromStorage)) {
      for (const item of fromStorage) {
        if (item?.endpoint && item?.keys?.p256dh && item?.keys?.auth && !merged.has(item.endpoint)) {
          storageCount += 1;
          merged.set(item.endpoint, { ...item, storageSource: 'supabase-storage' });
        }
      }
    }
  }

  // 3. In-memory runtime subscribers (not yet in SQL/Storage)
  for (const [endpoint, sub] of subscriptionsMemory.entries()) {
    if (!merged.has(endpoint)) {
      memoryCount += 1;
      merged.set(endpoint, { ...sub, storageSource: sub.storageSource || 'memory' });
    }
  }

  // 4. Extra subscriptions if passed explicitly
  if (Array.isArray(extraSubscriptions)) {
    for (const sub of extraSubscriptions) {
      if (sub?.endpoint && sub?.keys?.p256dh && sub?.keys?.auth && !merged.has(sub.endpoint)) {
        memoryCount += 1;
        merged.set(sub.endpoint, { ...sub, storageSource: 'memory' });
      }
    }
  }

  const list = Array.from(merged.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

  return {
    list,
    supabaseTableReady,
    supabaseTableError,
    sqlCount,
    storageCount,
    memoryCount,
  };
}

async function getAllSubscriptions(
  extraSubscriptions?: StoredPushSubscription[]
): Promise<StoredPushSubscription[]> {
  const { list } = await getAllSubscriptionsWithMeta(extraSubscriptions);
  return list;
}

export async function getSubscriptionCount(): Promise<number> {
  const subs = await getAllSubscriptions();
  return subs.length;
}

export async function getPushDiagnosticsSnapshot(): Promise<PushDiagnosticsSnapshot> {
  const pubKey = await ensureVapidReady();
  const { list, supabaseTableReady, supabaseTableError, sqlCount, storageCount, memoryCount } =
    await getAllSubscriptionsWithMeta();

  const sanitized = list.map(sanitizeSubscriber);
  const byRole = {
    candidat: sanitized.filter((s) => s.userRole === 'candidat').length,
    entreprise: sanitized.filter((s) => s.userRole === 'entreprise').length,
    superadmin: sanitized.filter((s) => s.userRole === 'superadmin').length,
  };

  const preview =
    pubKey.length > 24 ? `${pubKey.slice(0, 14)}…${pubKey.slice(-8)}` : pubKey || 'Non générée';

  return {
    checkedAt: new Date().toISOString(),
    vapidReady,
    vapidPersistent: isVapidPersistent(),
    vapidSource,
    vapidPublicKeyPreview: preview,
    supabaseAdminConfigured: hasSupabaseAdminKey(),
    supabaseTableReady,
    supabaseTableError,
    counts: {
      total: sanitized.length,
      supabaseSql: sqlCount,
      supabaseStorage: storageCount,
      memory: memoryCount,
      byRole,
    },
    subscribers: sanitized,
  };
}

export interface DiagnosticPushSendInput {
  title: string;
  body: string;
  url?: string;
  mode: 'all' | 'role' | 'subscriber';
  targetRole?: string;
  subscriberId?: string;
}

export async function sendDiagnosticPush(input: DiagnosticPushSendInput): Promise<{
  checkedAt: string;
  totalTargeted: number;
  sent: number;
  failed: number;
  pruned: number;
  totalDurationMs: number;
  results: PushDeliveryResultItem[];
}> {
  const startedAt = Date.now();
  await ensureVapidReady();
  const allSubs = await getAllSubscriptions();

  const targets = allSubs.filter((sub) => {
    if (input.mode === 'subscriber' && input.subscriberId) {
      return hashEndpoint(sub.endpoint) === input.subscriberId;
    }
    if (input.mode === 'role' && input.targetRole) {
      return (sub.userRole || 'candidat') === input.targetRole;
    }
    return true;
  });

  const payload = JSON.stringify({
    title: input.title,
    body: input.body,
    url: input.url || '/#/annonces-concours',
    tag: `mboko-diag-${Date.now()}`,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    timestamp: Date.now(),
  });

  let sent = 0;
  let failed = 0;
  let pruned = 0;

  const results: PushDeliveryResultItem[] = await Promise.all(
    targets.map(async (sub) => {
      const subStart = Date.now();
      const { provider, host } = detectPushProvider(sub.endpoint);
      const subscriberId = hashEndpoint(sub.endpoint);

      try {
        const res = await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          payload,
          { TTL: 86400 }
        );
        sent += 1;
        return {
          subscriberId,
          provider,
          endpointHost: host,
          userEmail: sub.userEmail || null,
          userRole: sub.userRole || 'candidat',
          ok: true,
          statusCode: res?.statusCode || 201,
          durationMs: Date.now() - subStart,
        };
      } catch (err: any) {
        failed += 1;
        const statusCode: number | null = typeof err?.statusCode === 'number' ? err.statusCode : null;
        let wasPruned = false;
        if (statusCode === 404 || statusCode === 410 || statusCode === 403) {
          await removePushSubscription(sub.endpoint);
          pruned += 1;
          wasPruned = true;
        }
        return {
          subscriberId,
          provider,
          endpointHost: host,
          userEmail: sub.userEmail || null,
          userRole: sub.userRole || 'candidat',
          ok: false,
          statusCode,
          durationMs: Date.now() - subStart,
          errorMessage:
            err?.body?.trim?.() ||
            err?.message ||
            (statusCode ? `Erreur Push HTTP ${statusCode}` : 'Échec de livraison Push'),
          pruned: wasPruned,
        };
      }
    })
  );

  return {
    checkedAt: new Date().toISOString(),
    totalTargeted: targets.length,
    sent,
    failed,
    pruned,
    totalDurationMs: Date.now() - startedAt,
    results,
  };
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
