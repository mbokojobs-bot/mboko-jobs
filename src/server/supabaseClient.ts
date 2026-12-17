import { createClient, SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://ijusirjgoqpuabteylds.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_KPIkwdA5cZcwhXkKr4bx_Q_SjlUh2wt';

let cachedClient: SupabaseClient | null = null;
let cachedAdminClient: SupabaseClient | null = null;
const unavailableTables = new Set<string>();
const NEVER_BLACKLIST_TABLES = new Set([
  'profiles',
  'push_subscriptions',
  'app_settings',
  'company_verifications',
]);

function readEnv(name: string): string {
  const raw = process.env[name];
  return typeof raw === 'string' ? raw.trim() : '';
}

export function getSupabaseUrl(): string {
  return readEnv('SUPABASE_URL') || readEnv('VITE_SUPABASE_URL') || DEFAULT_SUPABASE_URL;
}

export function hasSupabaseAdminKey(): boolean {
  return Boolean(readEnv('SUPABASE_SECRET_KEY') || readEnv('SUPABASE_SERVICE_ROLE_KEY'));
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (cachedAdminClient) return cachedAdminClient;
  const secretKey = readEnv('SUPABASE_SECRET_KEY') || readEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!secretKey) return null;

  cachedAdminClient = createClient(getSupabaseUrl(), secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cachedAdminClient;
}

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;

  const url = getSupabaseUrl();
  const key =
    readEnv('SUPABASE_SECRET_KEY') ||
    readEnv('SUPABASE_SERVICE_ROLE_KEY') ||
    readEnv('SUPABASE_PUBLISHABLE_KEY') ||
    readEnv('VITE_SUPABASE_PUBLISHABLE_KEY') ||
    DEFAULT_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return null;
  }

  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}

function isExpectedRestriction(message: string): boolean {
  return /permission denied|row-level security|does not exist|relation .* does not exist|schema cache/i.test(
    message
  );
}

function markTableIfUnavailable(table: string, message: string): void {
  if (!NEVER_BLACKLIST_TABLES.has(table) && isExpectedRestriction(message)) {
    unavailableTables.add(table);
  }
}

export async function insertIntoSupabase<T extends Record<string, any>>(
  table: string,
  payload: T
): Promise<{ ok: boolean; data?: any; error?: string }> {
  if (unavailableTables.has(table)) {
    return { ok: false, error: 'Supabase table unavailable' };
  }

  const supabase = getSupabaseAdminClient() || getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase client not initialized' };
  }

  try {
    const { data, error } = await supabase.from(table).insert(payload).select().single();
    if (error) {
      markTableIfUnavailable(table, error.message);
      if (!isExpectedRestriction(error.message)) {
        console.warn(`[Supabase] Insert into "${table}" warning:`, error.message);
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, data };
  } catch (err: any) {
    console.warn(`[Supabase] Insert into "${table}" exception:`, err?.message || err);
    return { ok: false, error: err?.message || 'Unknown Supabase error' };
  }
}

export async function upsertIntoSupabase<T extends Record<string, any>>(
  table: string,
  payload: T,
  onConflict: string
): Promise<{ ok: boolean; data?: any; error?: string }> {
  if (unavailableTables.has(table)) {
    return { ok: false, error: 'Supabase table unavailable' };
  }

  const supabase = getSupabaseAdminClient() || getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase client not initialized' };
  }

  try {
    const { data, error } = await supabase
      .from(table)
      .upsert(payload, { onConflict })
      .select()
      .single();
    if (error) {
      markTableIfUnavailable(table, error.message);
      if (!isExpectedRestriction(error.message)) {
        console.warn(`[Supabase] Upsert into "${table}" warning:`, error.message);
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, data };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unknown Supabase error' };
  }
}

export async function selectFromSupabase<T = any>(
  table: string,
  orderByColumn = 'created_at',
  limitCount = 200
): Promise<{ ok: boolean; data?: T[]; error?: string }> {
  if (unavailableTables.has(table)) {
    return { ok: false, error: 'Supabase table unavailable' };
  }

  const supabase = getSupabaseAdminClient() || getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase client not initialized' };
  }

  try {
    const query = supabase.from(table).select('*').limit(limitCount);
    const { data, error } = orderByColumn
      ? await query.order(orderByColumn, { ascending: false })
      : await query;

    if (error) {
      markTableIfUnavailable(table, error.message);
      if (!isExpectedRestriction(error.message)) {
        console.warn(`[Supabase] Select from "${table}" warning:`, error.message);
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, data: (data as T[]) || [] };
  } catch (err: any) {
    console.warn(`[Supabase] Select from "${table}" exception:`, err?.message || err);
    return { ok: false, error: err?.message || 'Unknown Supabase error' };
  }
}
