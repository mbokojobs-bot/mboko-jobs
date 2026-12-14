import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserProfile } from '../components/AuthModal';

interface AuthContextType {
  currentUser: UserProfile | null;
  login: (user: UserProfile) => void;
  logout: () => void;
  isAuthOpen: boolean;
  openAuth: () => void;
  closeAuth: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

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

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userSnap = await getDoc(userDocRef);
          if (userSnap.exists()) {
            const profileData = userSnap.data() as UserProfile;
            setCurrentUser(profileData);
            localStorage.setItem('mboko_jobs_user', JSON.stringify(profileData));
          } else {
            // Fallback profile if Firestore doc doesn't exist yet
            const defaultProfile: UserProfile = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Utilisateur Mboko',
              email: firebaseUser.email || '',
              role: 'candidat',
              phone: firebaseUser.phoneNumber || '+237 600000000',
              city: 'Douala',
              avatarUrl: firebaseUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
            };
            setCurrentUser(defaultProfile);
            localStorage.setItem('mboko_jobs_user', JSON.stringify(defaultProfile));
            // Try creating document
            await setDoc(userDocRef, defaultProfile, { merge: true });
          }
        } catch (err) {
          console.warn('Erreur synchronisation profil Firestore:', err);
        }
      } else {
        // If no Firebase Auth user, keep demo/local user if set, or keep null
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = (user: UserProfile) => {
    localStorage.setItem('mboko_jobs_user', JSON.stringify(user));
    setCurrentUser(user);
    setIsAuthOpen(false);
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore if not logged in via Firebase Auth
    }
    localStorage.removeItem('mboko_jobs_user');
    setCurrentUser(null);
  };

  const openAuth = () => setIsAuthOpen(true);
  const closeAuth = () => setIsAuthOpen(false);

  return (
    <AuthContext.Provider value={{ currentUser, login, logout, isAuthOpen, openAuth, closeAuth, loading }}>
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

