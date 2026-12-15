import { createClient, SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://ijusirjgoqpuabteylds.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_KPIkwdA5cZcwhXkKr4bx_Q_SjlUh2wt';

let cachedClient: SupabaseClient | null = null;
const unavailableTables = new Set<string>();

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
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

export function hasSupabaseAdminKey(): boolean {
  return Boolean(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function isExpectedRestriction(message: string): boolean {
  return /permission denied|row-level security|does not exist|relation .* does not exist/i.test(
    message
  );
}

export async function insertIntoSupabase<T extends Record<string, any>>(
  table: string,
  payload: T
): Promise<{ ok: boolean; data?: any; error?: string }> {
  if (unavailableTables.has(table)) {
    return { ok: false, error: 'Supabase table unavailable without service role key' };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase client not initialized' };
  }

  try {
    const { data, error } = await supabase.from(table).insert(payload).select().single();
    if (error) {
      if (isExpectedRestriction(error.message) && !hasSupabaseAdminKey()) {
        unavailableTables.add(table);
      } else {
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

export async function selectFromSupabase<T = any>(
  table: string,
  orderByColumn = 'created_at',
  limitCount = 100
): Promise<{ ok: boolean; data?: T[]; error?: string }> {
  if (unavailableTables.has(table)) {
    return { ok: false, error: 'Supabase table unavailable without service role key' };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase client not initialized' };
  }

  try {
    const query = supabase.from(table).select('*').limit(limitCount);
    const { data, error } = orderByColumn
      ? await query.order(orderByColumn, { ascending: false })
      : await query;

    if (error) {
      if (isExpectedRestriction(error.message) && !hasSupabaseAdminKey()) {
        unavailableTables.add(table);
      } else {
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
