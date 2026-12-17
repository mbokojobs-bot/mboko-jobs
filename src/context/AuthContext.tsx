import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { UserRole, VerificationStatus } from '../types';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  city: string;
  specialtyOrSector?: string;
  avatarUrl?: string;
  verificationStatus?: VerificationStatus | 'unsubmitted';
  verificationDocUrl?: string;
  verificationDocName?: string;
  verificationNote?: string;
  rccmNumber?: string;
  createdAt?: string;
  lastLoginAt?: string;
  loginCount?: number;
}

export const SUPERADMIN_EMAIL = 'mbokojobs@gmail.com';

let registrationInProgress = false;
export function setRegistrationInProgress(active: boolean) {
  registrationInProgress = active;
}

const recordedSessionLogins = new Set<string>();

interface AuthContextType {
  currentUser: UserProfile | null;
  login: (user: UserProfile) => void;
  logout: () => Promise<void>;
  isAuthOpen: boolean;
  openAuth: () => void;
  closeAuth: () => void;
  loading: boolean;
  getIdToken: () => Promise<string | null>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function isVerifiedSuperAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === SUPERADMIN_EMAIL);
}

function buildProfileFromSupabaseUser(sbUser: User, fallbackCached?: UserProfile | null): UserProfile {
  const meta = (sbUser.user_metadata || {}) as Record<string, any>;
  const isAdmin = isVerifiedSuperAdminEmail(sbUser.email);
  const nowIso = new Date().toISOString();

  const resolvedRole: UserRole = isAdmin
    ? 'superadmin'
    : meta.role === 'entreprise' || fallbackCached?.role === 'entreprise'
      ? 'entreprise'
      : 'candidat';

  return {
    id: sbUser.id,
    name:
      meta.name ||
      fallbackCached?.name ||
      sbUser.email?.split('@')[0] ||
      (isAdmin ? 'Super Admin Mboko' : 'Utilisateur Mboko'),
    email: sbUser.email || fallbackCached?.email || '',
    role: resolvedRole,
    phone: meta.phone || fallbackCached?.phone || '',
    city: meta.city || fallbackCached?.city || 'Douala',
    specialtyOrSector: meta.specialtyOrSector || fallbackCached?.specialtyOrSector || '',
    avatarUrl: meta.avatarUrl || fallbackCached?.avatarUrl || '',
    rccmNumber: meta.rccmNumber || fallbackCached?.rccmNumber || '',
    verificationStatus:
      meta.verificationStatus ||
      fallbackCached?.verificationStatus ||
      (resolvedRole === 'entreprise' ? 'unsubmitted' : undefined),
    verificationDocUrl: meta.verificationDocUrl || fallbackCached?.verificationDocUrl || '',
    verificationDocName: meta.verificationDocName || fallbackCached?.verificationDocName || '',
    verificationNote: meta.verificationNote || fallbackCached?.verificationNote || '',
    createdAt: meta.createdAt || sbUser.created_at || fallbackCached?.createdAt || nowIso,
    lastLoginAt: meta.lastLoginAt || sbUser.last_sign_in_at || nowIso,
    loginCount:
      typeof meta.loginCount === 'number'
        ? meta.loginCount
        : typeof fallbackCached?.loginCount === 'number'
          ? fallbackCached.loginCount
          : 1,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('mboko_jobs_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.id?.startsWith('demo-')) {
          localStorage.removeItem('mboko_jobs_user');
          return null;
        }
        return parsed;
      } catch {
        return null;
      }
    }
    return null;
  });

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const syncUserFromSession = useCallback(async (session: Session | null) => {
    if (!session?.user) {
      if (!registrationInProgress) {
        recordedSessionLogins.clear();
        setCurrentUser(null);
        localStorage.removeItem('mboko_jobs_user');
      }
      return;
    }

    if (registrationInProgress) return;

    const sbUser = session.user;
    const accessToken = session.access_token;

    try {
      let cachedProfile: UserProfile | null = null;
      const savedRaw = localStorage.getItem('mboko_jobs_user');
      if (savedRaw) {
        try {
          const parsed = JSON.parse(savedRaw) as UserProfile;
          if (parsed.id === sbUser.id) {
            cachedProfile = parsed;
          }
        } catch {
          // ignore corrupted cache
        }
      }

      let profile = buildProfileFromSupabaseUser(sbUser, cachedProfile);

      const [meRes, dbProfileRes] = await Promise.all([
        fetch('/api/company-verification/me', {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        Promise.resolve(
          supabase
            .from('profiles')
            .select('*')
            .eq('id', sbUser.id)
            .maybeSingle()
        )
          .then((r) => (r.error ? null : r.data))
          .catch(() => null),
      ]);

      if (dbProfileRes) {
        profile = {
          ...profile,
          name: dbProfileRes.name || profile.name,
          phone: dbProfileRes.phone || profile.phone,
          city: dbProfileRes.city || profile.city,
          specialtyOrSector: dbProfileRes.specialty_or_sector || profile.specialtyOrSector,
          rccmNumber: dbProfileRes.rccm_number || profile.rccmNumber,
          verificationStatus: dbProfileRes.verification_status || profile.verificationStatus,
          verificationNote: dbProfileRes.verification_note || profile.verificationNote,
          createdAt: dbProfileRes.created_at || profile.createdAt,
          lastLoginAt: dbProfileRes.last_login_at || profile.lastLoginAt,
          loginCount:
            typeof dbProfileRes.login_count === 'number'
              ? dbProfileRes.login_count
              : profile.loginCount,
        };
      }

      if (isVerifiedSuperAdminEmail(sbUser.email) || meRes?.isSuperAdmin) {
        profile.role = 'superadmin';
      }

      if (meRes?.verification) {
        profile = {
          ...profile,
          verificationStatus: meRes.verification.status,
          verificationDocUrl: meRes.verification.docUrl,
          verificationDocName: meRes.verification.docOriginalName,
          verificationNote: meRes.verification.reviewNote || '',
          rccmNumber: meRes.verification.rccmNumber || profile.rccmNumber || '',
        };
      } else if (profile.role === 'entreprise' && !profile.verificationStatus) {
        profile.verificationStatus = 'unsubmitted';
      }

      // Record login activity once per browser session
      if (!recordedSessionLogins.has(sbUser.id)) {
        recordedSessionLogins.add(sbUser.id);
        fetch('/api/auth/track-login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            name: profile.name,
            role: profile.role,
            phone: profile.phone,
            city: profile.city,
            specialtyOrSector: profile.specialtyOrSector,
          }),
        }).catch(() => {});
      }

      setCurrentUser(profile);
      localStorage.setItem('mboko_jobs_user', JSON.stringify(profile));
    } catch (err) {
      console.warn('Erreur synchronisation profil Supabase:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        await syncUserFromSession(data.session);
        if (active) setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      await syncUserFromSession(session);
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [syncUserFromSession]);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    try {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token || null;
    } catch {
      return null;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      await syncUserFromSession(data.session);
    }
  }, [syncUserFromSession]);

  const login = (user: UserProfile) => {
    const normalizedUser: UserProfile = isVerifiedSuperAdminEmail(user.email)
      ? { ...user, role: 'superadmin' }
      : user;
    if (normalizedUser.id) {
      recordedSessionLogins.add(normalizedUser.id);
    }
    localStorage.setItem('mboko_jobs_user', JSON.stringify(normalizedUser));
    setCurrentUser(normalizedUser);
    setIsAuthOpen(false);
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore if already signed out
    }
    recordedSessionLogins.clear();
    localStorage.removeItem('mboko_jobs_user');
    setCurrentUser(null);
  };

  const openAuth = () => setIsAuthOpen(true);
  const closeAuth = () => setIsAuthOpen(false);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        login,
        logout,
        isAuthOpen,
        openAuth,
        closeAuth,
        loading,
        getIdToken,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
