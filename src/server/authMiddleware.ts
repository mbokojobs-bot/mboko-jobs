import fs from 'fs';
import path from 'path';
import type { Request, Response, NextFunction } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';

function resolveFirebaseProjectId(): string {
  const fromEnv = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
  if (fromEnv && fromEnv.trim()) return fromEnv.trim();

  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
      if (parsed.projectId) return parsed.projectId;
    }
  } catch {
    // Fallback to public Firebase project ID
  }

  return 'gen-lang-client-0583662114';
}

const FIREBASE_PROJECT_ID = resolveFirebaseProjectId();
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

export const SUPERADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'mbokojobs@gmail.com'
).toLowerCase();

export interface AuthenticatedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

export function isSuperAdminUser(user?: AuthenticatedUser | null): boolean {
  if (!user) return false;
  return (
    user.email.toLowerCase() === SUPERADMIN_EMAIL &&
    user.emailVerified === true
  );
}

export async function verifyFirebaseTokenString(
  token: string
): Promise<AuthenticatedUser | null> {
  if (!token || token.length < 20) return null;
  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    const uid =
      typeof payload.user_id === 'string'
        ? payload.user_id
        : typeof payload.sub === 'string'
          ? payload.sub
          : '';
    if (!uid) return null;
    const email = typeof payload.email === 'string' ? payload.email : '';
    const emailVerified = Boolean(payload.email_verified);
    const name = typeof payload.name === 'string' ? payload.name : undefined;
    return { uid, email, emailVerified, name };
  } catch (err) {
    console.warn('[AUTH] Invalid Firebase ID token:', err instanceof Error ? err.message : err);
    return null;
  }
}

export async function extractAuthUser(
  req: Request
): Promise<AuthenticatedUser | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return verifyFirebaseTokenString(token);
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
