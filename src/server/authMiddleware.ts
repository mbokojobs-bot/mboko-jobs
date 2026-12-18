import type { Request, Response, NextFunction } from 'express';
import { getSupabaseClient } from './supabaseClient.js';

export const SUPERADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'mbokojobs@gmail.com'
).toLowerCase();

export interface AuthenticatedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  role?: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

export function isSuperAdminUser(user?: AuthenticatedUser | null): boolean {
  if (!user || !user.email) return false;
  return user.email.trim().toLowerCase() === SUPERADMIN_EMAIL;
}

export async function verifySupabaseTokenString(
  token: string
): Promise<AuthenticatedUser | null> {
  if (!token || token.length < 20) return null;
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return null;
    }

    const user = data.user;
    const meta = (user.user_metadata || {}) as Record<string, any>;
    const email = user.email || '';
    const emailVerified = Boolean(user.email_confirmed_at || user.confirmed_at);

    return {
      uid: user.id,
      email,
      emailVerified,
      name: typeof meta.name === 'string' ? meta.name : undefined,
      role: email.toLowerCase() === SUPERADMIN_EMAIL ? 'superadmin' : meta.role,
    };
  } catch (err) {
    console.warn('[AUTH] Invalid Supabase access token:', err instanceof Error ? err.message : err);
    return null;
  }
}

export async function extractAuthUser(
  req: Request
): Promise<AuthenticatedUser | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return verifySupabaseTokenString(token);
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const user = await extractAuthUser(req);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Authentification requise. Veuillez vous connecter.',
    });
  }
  req.authUser = user;
  next();
}

export async function requireSuperAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const user = await extractAuthUser(req);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Session administrateur requise.',
    });
  }
  if (!isSuperAdminUser(user)) {
    return res.status(403).json({
      success: false,
      message:
        'Accès refusé. Cette action est réservée au Super Administrateur vérifié Mboko Jobs.',
    });
  }
  req.authUser = user;
  next();
}
