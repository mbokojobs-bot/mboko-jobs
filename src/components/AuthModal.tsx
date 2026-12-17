import React, { useState, useRef } from 'react';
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
  ArrowRight,
  Loader2,
  Upload,
  FileCheck,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { isVerifiedSuperAdminEmail, type UserProfile } from '../context/AuthContext';
import { APP_IMAGES, handleImageFallback } from '../lib/images';

export type { UserProfile };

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
  initialRole = 'candidat',
}) => {
  const [role, setRole] = useState<'candidat' | 'entreprise'>(initialRole);
  const [isSignUp, setIsSignUp] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+237 ');
  const [city, setCity] = useState('Douala');
  const [sector, setSector] = useState('');
  const [rccmNumber, setRccmNumber] = useState('');
  const [verificationFile, setVerificationFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Le document justificatif ne doit pas dépasser 5 Mo.');
      return;
    }
    setErrorMsg('');
    setVerificationFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email || !password) {
      setErrorMsg("Veuillez remplir l'adresse email et le mot de passe.");
      return;
    }

    if (isSignUp && role === 'entreprise' && !verificationFile) {
      setErrorMsg(
        "Pour valider votre entreprise, veuillez importer un justificatif officiel (RCCM, Patente, NIU ou Attestation)."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      if (isSignUp) {
        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const firebaseUser = userCredential.user;

        const displayName =
          name.trim() || (role === 'candidat' ? 'Candidat Mboko' : 'Entreprise Partenaire');
        await updateProfile(firebaseUser, { displayName });

        let verificationMeta: {
          verificationStatus?: 'pending' | 'approved' | 'rejected' | 'unsubmitted';
          verificationDocUrl?: string;
          verificationDocName?: string;
        } = {};

        if (role === 'entreprise' && verificationFile) {
          const idToken = await firebaseUser.getIdToken();
          const formData = new FormData();
          formData.append('verificationDoc', verificationFile);
          formData.append('companyName', displayName);
          formData.append('phone', phone.trim());
          formData.append('city', city);
          formData.append('sector', sector.trim() || 'Services & Commerce');
          formData.append('rccmNumber', rccmNumber.trim());

          const uploadRes = await fetch('/api/company-verification/upload', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${idToken}`,
            },
            body: formData,
          });
          const uploadData = await uploadRes.json().catch(() => null);
          if (!uploadRes.ok || !uploadData?.success) {
            throw new Error(
              uploadData?.message || "Échec de l'envoi du justificatif d'entreprise."
            );
          }

          verificationMeta = {
            verificationStatus: 'pending',
            verificationDocUrl: uploadData.verification?.docUrl || '',
            verificationDocName: uploadData.verification?.docOriginalName || verificationFile.name,
          };
        }

        const userData: UserProfile = {
          id: firebaseUser.uid,
          name: displayName,
          email: firebaseUser.email || email.trim(),
          role,
          phone: phone.trim(),
          city,
          specialtyOrSector:
            sector.trim() || (role === 'candidat' ? 'Gestion & RH' : 'Services & Commerce'),
          avatarUrl: '',
          rccmNumber: rccmNumber.trim() || '',
          ...verificationMeta,
        };

        try {
          await setDoc(doc(db, 'users', firebaseUser.uid), userData);
        } catch {
          // Profile stays cached locally & on backend even if Firestore rules defer write
        }

        localStorage.setItem('mboko_jobs_user', JSON.stringify(userData));
        onLoginSuccess(userData);
        onClose();
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const firebaseUser = userCredential.user;
        const idToken = await firebaseUser.getIdToken();

        const [userSnap, meRes] = await Promise.all([
          getDoc(doc(db, 'users', firebaseUser.uid)).catch(() => null),
          fetch('/api/company-verification/me', {
            headers: { Authorization: `Bearer ${idToken}` },
          })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);

        const isAdmin =
          isVerifiedSuperAdminEmail(firebaseUser.email, firebaseUser.emailVerified) ||
          Boolean(meRes?.isSuperAdmin);

        let userData: UserProfile;
        if (userSnap && userSnap.exists()) {
          userData = userSnap.data() as UserProfile;
          if (isAdmin && userData.role !== 'superadmin') {
            userData = { ...userData, id: firebaseUser.uid, role: 'superadmin' };
            setDoc(doc(db, 'users', firebaseUser.uid), userData, { merge: true }).catch(() => {});
          }
        } else {
          userData = {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || 'Utilisateur Mboko',
            email: firebaseUser.email || email.trim(),
            role: isAdmin ? 'superadmin' : role,
            phone,
            city,
            avatarUrl: '',
          };
          setDoc(doc(db, 'users', firebaseUser.uid), userData, { merge: true }).catch(() => {});
        }

        if (isAdmin) {
          userData.role = 'superadmin';
        }
        if (meRes?.verification) {
          userData.verificationStatus = meRes.verification.status;
          userData.verificationDocUrl = meRes.verification.docUrl;
          userData.verificationDocName = meRes.verification.docOriginalName;
          userData.verificationNote = meRes.verification.reviewNote;
        }

        localStorage.setItem('mboko_jobs_user', JSON.stringify(userData));
        onLoginSuccess(userData);
        onClose();
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      if (err.code === 'auth/email-already-in-use') {
        setErrorMsg('Cet email est déjà utilisé. Veuillez vous connecter.');
      } else if (
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/invalid-credential'
      ) {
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
      const idToken = await firebaseUser.getIdToken();

      const [userSnap, meRes] = await Promise.all([
        getDoc(doc(db, 'users', firebaseUser.uid)).catch(() => null),
        fetch('/api/company-verification/me', {
          headers: { Authorization: `Bearer ${idToken}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      const isAdmin =
        isVerifiedSuperAdminEmail(firebaseUser.email, firebaseUser.emailVerified) ||
        Boolean(meRes?.isSuperAdmin);

      let userData: UserProfile;
      if (userSnap && userSnap.exists()) {
        userData = userSnap.data() as UserProfile;
        if (isAdmin && userData.role !== 'superadmin') {
          userData = { ...userData, id: firebaseUser.uid, role: 'superadmin' };
          setDoc(doc(db, 'users', firebaseUser.uid), userData, { merge: true }).catch(() => {});
        }
      } else {
        userData = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'Utilisateur Mboko',
          email: firebaseUser.email || '',
          role: isAdmin ? 'superadmin' : role,
          phone: firebaseUser.phoneNumber || '+237 600000000',
          city: city || 'Douala',
          avatarUrl: firebaseUser.photoURL || '',
          verificationStatus:
            !isAdmin && role === 'entreprise' ? 'unsubmitted' : 'approved',
        };
        setDoc(doc(db, 'users', firebaseUser.uid), userData, { merge: true }).catch(() => {});
      }

      if (isAdmin) {
        userData.role = 'superadmin';
      }
      if (meRes?.verification) {
        userData.verificationStatus = meRes.verification.status;
        userData.verificationDocUrl = meRes.verification.docUrl;
        userData.verificationDocName = meRes.verification.docOriginalName;
        userData.verificationNote = meRes.verification.reviewNote;
      } else if (userData.role === 'entreprise' && !userData.verificationStatus) {
        userData.verificationStatus = 'unsubmitted';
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
      } else if (err.code === 'auth/unauthorized-domain') {
        setErrorMsg(
          `Domaine non autorisé dans Firebase Auth (${window.location.hostname}). Ajoutez-le dans Firebase Console > Authentication > Settings > Authorized domains.`
        );
      } else {
        setErrorMsg(err.message || 'Erreur lors de la connexion Google.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-md overflow-y-auto">
      <AnimatePresence>
        <motion.div
          initial={{ scale: 0.96, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0 }}
          className="bg-white border border-emerald-500/35 neon-emerald-ring rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-5 shadow-2xl relative my-6 max-h-[92vh] overflow-y-auto"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Modal Header */}
          <div className="text-center space-y-2 pr-6">
            <div className="w-13 h-13 rounded-full overflow-hidden p-0.5 bg-emerald-600 shadow-md shadow-emerald-500/25 mx-auto mb-2">
              <img
                src={APP_IMAGES.logo}
                alt="Mboko Jobs"
                loading="eager"
                decoding="async"
                onError={(e) => handleImageFallback(e, APP_IMAGES.logo)}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {isSignUp ? 'Créer un Compte' : 'Connexion à votre Espace'}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {isSignUp
                ? 'Rejoignez le réseau emploi vérifié au Cameroun'
                : 'Accédez à votre espace candidat, entreprise ou administration'}
            </p>
          </div>

          {/* Role selector tab */}
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setRole('candidat')}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                role === 'candidat'
                  ? 'bg-white text-slate-900 shadow-sm border border-emerald-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4 text-emerald-600" />
              <span>Candidat</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('entreprise')}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                role === 'entreprise'
                  ? 'bg-white text-slate-900 shadow-sm border border-emerald-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-4 h-4 text-emerald-600" />
              <span>Entreprise / PME</span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl text-center">
              {errorMsg}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isSignUp && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {role === 'candidat' ? 'Nom et Prénom' : 'Raison Sociale / Nom Entreprise *'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      role === 'candidat' ? 'ex: Tchamba Eric' : 'ex: Kumba Tech Solutions SARL'
                    }
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Adresse Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemple@domaine.cm"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mot de Passe</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                  required
                />
              </div>
            </div>

            {isSignUp && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Téléphone WhatsApp
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+237 6..."
                        className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Ville</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition appearance-none cursor-pointer"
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {role === 'candidat' ? 'Spécialité / Métier' : "Secteur d'Activité"}
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      placeholder={
                        role === 'candidat'
                          ? 'ex: Comptabilité / Télécom'
                          : 'ex: Informatique & Réseaux'
                      }
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                {/* Mandatory Company Attestation Document Upload */}
                {role === 'entreprise' && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-emerald-500/30 space-y-3">
                    <div className="flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Justificatif officiel d'entreprise *
                        </p>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          Importez votre Registre du Commerce (RCCM), Patente, NIU ou Attestation
                          pour validation par notre administration.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        N° RCCM / NIU (Optionnel)
                      </label>
                      <input
                        type="text"
                        value={rccmNumber}
                        onChange={(e) => setRccmNumber(e.target.value)}
                        placeholder="ex: RC/DLA/2023/B/1420"
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 transition"
                      />
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    {verificationFile ? (
                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="font-semibold text-emerald-900 truncate">
                              {verificationFile.name}
                            </p>
                            <p className="text-[10px] text-emerald-700 font-mono tabular-nums">
                              {(verificationFile.size / 1024).toFixed(0)} Ko
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setVerificationFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-white transition cursor-pointer"
                          aria-label="Retirer le document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-3 px-4 border-2 border-dashed border-emerald-400/60 hover:border-emerald-600 bg-white rounded-xl text-xs font-semibold text-slate-700 hover:text-emerald-700 transition flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-emerald-600" />
                        <span>Importer le justificatif (PDF, JPG, PNG · max 5 Mo)</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs neon-emerald-btn transition flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Traitement en cours...</span>
                </>
              ) : (
                <>
                  <span>
                    {isSignUp
                      ? role === 'entreprise'
                        ? 'Soumettre le dossier Entreprise'
                        : "Finaliser l'Inscription"
                      : 'Se Connecter'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="relative my-2.5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase">
                <span className="bg-white px-3 text-slate-400 font-bold tracking-wider">
                  Ou connexion rapide
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold rounded-xl text-xs shadow-xs transition flex items-center justify-center gap-2.5 cursor-pointer hover:border-slate-400 disabled:opacity-60"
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

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorMsg('');
              }}
              className="text-xs text-slate-600 font-semibold hover:text-emerald-700 transition underline cursor-pointer"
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
