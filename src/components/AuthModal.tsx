import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  User, 
  Building2, 
  Lock, 
  Mail, 
  Phone, 
  MapPin, 
  Briefcase, 
  CheckCircle2, 
  ArrowRight,
  Loader2
} from 'lucide-react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import logoImg from '../assets/images/mboko_jobs_logo_1785221201633.jpg';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'candidat' | 'entreprise';
  phone: string;
  city: string;
  specialtyOrSector?: string;
  avatarUrl?: string;
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserProfile) => void;
  initialRole?: 'candidat' | 'entreprise';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  initialRole = 'candidat'
}) => {
  const [role, setRole] = useState<'candidat' | 'entreprise'>(initialRole);
  const [isSignUp, setIsSignUp] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+237 ');
  const [city, setCity] = useState('Douala');
  const [sector, setSector] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email || !password) {
      setErrorMsg('Veuillez remplir l\'adresse email et le mot de passe.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (isSignUp) {
        // 1. Create Firebase Auth user
        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const firebaseUser = userCredential.user;

        const displayName = name.trim() || (role === 'candidat' ? 'Candidat Mboko' : 'PME Partenaire');
        await updateProfile(firebaseUser, { displayName });

        const userData: UserProfile = {
          id: firebaseUser.uid,
          name: displayName,
          email: firebaseUser.email || email.trim(),
          role,
          phone: phone.trim(),
          city,
          specialtyOrSector: sector.trim() || (role === 'candidat' ? 'Gestion & RH' : 'Services & Commerce'),
          avatarUrl: role === 'candidat' 
            ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
            : 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80'
        };

        // 2. Save User Document to Firestore Database
        await setDoc(doc(db, 'users', firebaseUser.uid), userData);

        localStorage.setItem('mboko_jobs_user', JSON.stringify(userData));
        onLoginSuccess(userData);
        onClose();
      } else {
        // 1. Sign In via Firebase Auth
        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const firebaseUser = userCredential.user;

        // 2. Fetch User Profile from Firestore
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userDocRef);

        let userData: UserProfile;

        if (userSnap.exists()) {
          userData = userSnap.data() as UserProfile;
        } else {
          userData = {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || 'Utilisateur Mboko',
            email: firebaseUser.email || email.trim(),
            role,
            phone,
            city,
            avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
          };
          await setDoc(userDocRef, userData, { merge: true });
        }

        localStorage.setItem('mboko_jobs_user', JSON.stringify(userData));
        onLoginSuccess(userData);
        onClose();
      }
    } catch (err: any) {
      console.error('Firebase Auth error:', err);
      if (err.code === 'auth/email-already-in-use') {
        setErrorMsg('Cet email est déjà utilisé. Veuillez vous connecter.');
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setErrorMsg('Email ou mot de passe incorrect.');
      } else if (err.code === 'auth/weak-password') {
        setErrorMsg('Le mot de passe doit contenir au moins 6 caractères.');
      } else if (err.code === 'auth/invalid-email') {
        setErrorMsg('Adresse email invalide.');
      } else {
        setErrorMsg(err.message || 'Une erreur est survenue lors de la connexion.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUser = userCredential.user;

      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userSnap = await getDoc(userDocRef);

      let userData: UserProfile;

      if (userSnap.exists()) {
        userData = userSnap.data() as UserProfile;
      } else {
        userData = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'Utilisateur Mboko',
          email: firebaseUser.email || '',
          role: role,
          phone: firebaseUser.phoneNumber || '+237 600000000',
          city: city || 'Douala',
          avatarUrl: firebaseUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
        };
        await setDoc(userDocRef, userData, { merge: true });
      }

      localStorage.setItem('mboko_jobs_user', JSON.stringify(userData));
      onLoginSuccess(userData);
      onClose();
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        setErrorMsg('La fenêtre de connexion Google a été fermée.');
      } else if (err.code === 'auth/popup-blocked') {
        setErrorMsg('Pop-up bloqué par le navigateur. Veuillez autoriser les pop-ups.');
      } else {
        setErrorMsg(err.message || 'Erreur lors de la connexion Google.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md overflow-y-auto">
      <AnimatePresence>
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white border border-emerald-500/30 rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Modal Header */}
          <div className="text-center space-y-2 pr-6">
            <div className="w-14 h-14 rounded-full overflow-hidden p-0.5 bg-gradient-to-tr from-emerald-600 via-emerald-400 to-emerald-800 shadow-md shadow-emerald-500/30 mx-auto mb-2">
              <img src={logoImg} alt="Mboko Jobs" className="w-full h-full object-cover rounded-full" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">
              {isSignUp ? 'Créer un Compte' : 'Connexion à votre Espace'}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {isSignUp 
                ? 'Rejoignez le réseau professionnel #1 au Cameroun' 
                : 'Accédez à vos candidatures, offres et statistiques'}
            </p>
          </div>

          {/* Role selector tab */}
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setRole('candidat')}
              className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer ${
                role === 'candidat'
                  ? 'bg-white text-slate-900 shadow-md shadow-slate-200 border border-slate-200/90'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4 text-orange-500" />
              <span>Candidat</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('entreprise')}
              className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer ${
                role === 'entreprise'
                  ? 'bg-white text-slate-900 shadow-md shadow-slate-200 border border-slate-200/90'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-4 h-4 text-emerald-600" />
              <span>Entreprise / PME</span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-xl text-center">
              {errorMsg}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {isSignUp && (
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  {role === 'candidat' ? 'Nom et Prénom' : 'Raison Sociale / Nom PME'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={role === 'candidat' ? 'ex: Tchamba Eric' : 'ex: Kumba Tech Solutions'}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white transition"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Adresse Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemple@domaine.cm"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Mot de Passe
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white transition"
                  required
                />
              </div>
            </div>

            {isSignUp && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1">
                      Téléphone WhatsApp
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+237 6..."
                        className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1">
                      Ville
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white transition appearance-none cursor-pointer"
                      >
                        <option value="Douala">Douala</option>
                        <option value="Yaoundé">Yaoundé</option>
                        <option value="Garoua">Garoua</option>
                        <option value="Bafoussam">Bafoussam</option>
                        <option value="Bamenda">Bamenda</option>
                        <option value="Kribi">Kribi</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">
                    {role === 'candidat' ? 'Spécialité / Métier' : 'Secteur d\'Activité'}
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      placeholder={role === 'candidat' ? 'ex: Comptabilité / Télécom' : 'ex: Informatique & Réseaux'}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white transition"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-lg shadow-orange-500/25 transition flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Vérification...</span>
                </>
              ) : (
                <>
                  <span>{isSignUp ? 'Finaliser l\'Inscription' : 'Se Connecter'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Divider */}
            <div className="relative my-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase">
                <span className="bg-white px-3 text-slate-400 font-extrabold tracking-wider">
                  Ou connexion rapide
                </span>
              </div>
            </div>

            {/* Google Sign In Button */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-extrabold rounded-xl text-xs shadow-sm transition flex items-center justify-center gap-2.5 cursor-pointer hover:border-slate-400 disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continuer avec Google</span>
            </button>
          </form>

          {/* Toggle between Login and Signup */}
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorMsg('');
              }}
              className="text-xs text-slate-600 font-bold hover:text-orange-600 transition underline cursor-pointer"
            >
              {isSignUp 
                ? 'Déjà un compte ? Connectez-vous ici' 
                : 'Pas encore de compte ? Inscrivez-vous gratuitement'}
            </button>
          </div>

        </motion.div>
      </AnimatePresence>
    </div>
  );
};
