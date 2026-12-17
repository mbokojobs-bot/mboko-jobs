import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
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

export function isVerifiedSuperAdminEmail(email?: string | null, emailVerified?: boolean): boolean {
  return Boolean(
    email &&
      email.trim().toLowerCase() === SUPERADMIN_EMAIL &&
      emailVerified === true
  );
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

  const syncUserFromSources = useCallback(async (firebaseUser: typeof auth.currentUser) => {
    if (!firebaseUser) return;
    if (registrationInProgress) return;

    try {
      const idToken = await firebaseUser.getIdToken();
      const userDocRef = doc(db, 'users', firebaseUser.uid);

      const [userSnap, meRes] = await Promise.all([
        getDoc(userDocRef).catch(() => null),
        fetch('/api/company-verification/me', {
          headers: { Authorization: `Bearer ${idToken}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      const superAdminByToken =
        isVerifiedSuperAdminEmail(firebaseUser.email, firebaseUser.emailVerified) ||
        Boolean(meRes?.isSuperAdmin);

      const nowIso = new Date().toISOString();
      let profile: UserProfile;

      if (userSnap && userSnap.exists()) {
        const raw = userSnap.data() as UserProfile;
        const alreadyRecorded = recordedSessionLogins.has(firebaseUser.uid);
        const nextCount = alreadyRecorded
          ? typeof raw.loginCount === 'number'
            ? raw.loginCount
            : 1
          : (typeof raw.loginCount === 'number' ? raw.loginCount : 0) + 1;

        profile = {
          ...raw,
          id: firebaseUser.uid,
          email: raw.email || firebaseUser.email || '',
          role: superAdminByToken ? 'superadmin' : raw.role || 'candidat',
          createdAt: raw.createdAt || nowIso,
          lastLoginAt: alreadyRecorded ? raw.lastLoginAt || nowIso : nowIso,
          loginCount: nextCount,
        };

        if (!alreadyRecorded) {
          recordedSessionLogins.add(firebaseUser.uid);
          setDoc(
            userDocRef,
            superAdminByToken && raw.role !== 'superadmin'
              ? { ...profile, role: 'superadmin' }
              : { lastLoginAt: nowIso, loginCount: nextCount },
            { merge: true }
          ).catch(() => {});
        } else if (superAdminByToken && raw.role !== 'superadmin') {
          setDoc(userDocRef, { ...profile, role: 'superadmin' }, { merge: true }).catch(() => {});
        }
      } else if (superAdminByToken) {
        profile = {
          id: firebaseUser.uid,
          name:
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'Super Admin Mboko',
          email: firebaseUser.email || SUPERADMIN_EMAIL,
          role: 'superadmin',
          phone: firebaseUser.phoneNumber || '+237 600000000',
          city: 'Douala',
          avatarUrl: firebaseUser.photoURL || '',
          createdAt: nowIso,
          lastLoginAt: nowIso,
          loginCount: 1,
        };
        recordedSessionLogins.add(firebaseUser.uid);
        setDoc(userDocRef, profile, { merge: true }).catch(() => {});
      } else if (userSnap && !userSnap.exists()) {
        // Strict registration enforcement: never auto-log unregistered non-admin accounts
        if (!registrationInProgress) {
          localStorage.removeItem('mboko_jobs_user');
          setCurrentUser(null);
          await signOut(auth).catch(() => {});
        }
        return;
      } else {
        // Firestore temporarily unreachable: keep existing cached profile if matching uid
        const saved = localStorage.getItem('mboko_jobs_user');
        if (saved) {
          try {
            const parsed = JSON.parse(saved) as UserProfile;
            if (parsed.id === firebaseUser.uid) {
              setCurrentUser(parsed);
              return;
            }
          } catch {
            // Fall through
          }
        }
        return;
      }

      if (meRes?.verification) {
        profile = {
          ...profile,
          verificationStatus: meRes.verification.status,
          verificationDocUrl: meRes.verification.docUrl,
          verificationDocName: meRes.verification.docOriginalName,
          verificationNote: meRes.verification.reviewNote || '',
          rccmNumber: meRes.verification.rccmNumber || '',
        };
      } else if (profile.role === 'entreprise' && !profile.verificationStatus) {
        profile.verificationStatus = 'unsubmitted';
      }

      setCurrentUser(profile);
      localStorage.setItem('mboko_jobs_user', JSON.stringify(profile));
    } catch (err) {
      console.warn('Erreur synchronisation profil:', err);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        await syncUserFromSources(firebaseUser);
      } else {
        recordedSessionLogins.clear();
        setCurrentUser(null);
        localStorage.removeItem('mboko_jobs_user');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [syncUserFromSources]);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    const user = auth.currentUser;
    if (!user) return null;
    try {
      return await user.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncUserFromSources(auth.currentUser);
    }
  }, [syncUserFromSources]);

  const login = (user: UserProfile) => {
    const fbUser = auth.currentUser;
    const normalizedUser: UserProfile =
      isVerifiedSuperAdminEmail(fbUser?.email, fbUser?.emailVerified)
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
      await signOut(auth);
    } catch {
      // Ignore if already signed out
    }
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
