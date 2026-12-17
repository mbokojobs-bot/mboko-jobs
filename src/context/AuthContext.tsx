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
}

export const SUPERADMIN_EMAIL = 'mbokojobs@gmail.com';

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

      let profile: UserProfile;
      if (userSnap && userSnap.exists()) {
        const raw = userSnap.data() as UserProfile;
        profile = {
          ...raw,
          id: firebaseUser.uid,
          email: raw.email || firebaseUser.email || '',
          role: superAdminByToken ? 'superadmin' : raw.role || 'candidat',
        };
        if (superAdminByToken && raw.role !== 'superadmin') {
          setDoc(userDocRef, profile, { merge: true }).catch(() => {});
        }
      } else {
        profile = {
          id: firebaseUser.uid,
          name:
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'Utilisateur Mboko',
          email: firebaseUser.email || '',
          role: superAdminByToken ? 'superadmin' : 'candidat',
          phone: firebaseUser.phoneNumber || '+237 600000000',
          city: 'Douala',
          avatarUrl: firebaseUser.photoURL || '',
        };
        setDoc(userDocRef, profile, { merge: true }).catch(() => {});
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
