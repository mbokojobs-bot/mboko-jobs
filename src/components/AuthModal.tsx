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
  CheckCircle2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  isVerifiedSuperAdminEmail,
  setRegistrationInProgress,
  type UserProfile,
} from '../context/AuthContext';
import { APP_IMAGES, handleImageFallback } from '../lib/images';

export type { UserProfile };

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserProfile) => void;
  initialRole?: 'candidat' | 'entreprise';
}

function translateAuthError(raw?: string | null): string {
  const msg = String(raw || '').trim();
  if (!msg) return "Une erreur est survenue lors de l'authentification. Veuillez réessayer.";
  if (/already registered|already exists|already been registered/i.test(msg)) {
    return 'Cet email est déjà inscrit. Veuillez vous connecter.';
  }
  if (/invalid login credentials|invalid email or password/i.test(msg)) {
    return "Compte introuvable ou mot de passe incorrect. Si vous n'êtes pas encore inscrit, cliquez sur « Inscrivez-vous gratuitement ».";
  }
  if (/email not confirmed/i.test(msg)) {
    return "Votre adresse email n'est pas encore confirmée. Cliquez sur le lien reçu par email ou renvoyez le lien ci-dessous.";
  }
  if (/rate limit|too many requests|for security purposes/i.test(msg)) {
    return 'Trop de tentatives rapprochées. Veuillez patienter une minute avant de réessayer.';
  }
  if (/password.*(6|short|weak|character)/i.test(msg)) {
    return 'Le mot de passe doit contenir au moins 6 caractères.';
  }
  if (/invalid email|unable to validate email/i.test(msg)) {
    return 'Adresse email invalide. Vérifiez le format saisi.';
  }
  if (/signups? not allowed|signup.*disabled/i.test(msg)) {
    return "Les inscriptions par email sont temporairement désactivées sur le projet Supabase.";
  }
  if (/network|failed to fetch|fetch/i.test(msg)) {
    return 'Connexion réseau instable. Vérifiez votre connexion Internet puis réessayez.';
  }
  return msg;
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
  const [infoMsg, setInfoMsg] = useState('');
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleResendConfirmation = async () => {
    const targetEmail = (pendingConfirmEmail || email).trim().toLowerCase();
    if (!targetEmail) return;
    setResendingEmail(true);
    setErrorMsg('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
      });
      if (error) {
        setErrorMsg(translateAuthError(error.message));
      } else {
        setInfoMsg(
          `Un nouveau lien de confirmation a été envoyé à ${targetEmail}. Vérifiez aussi vos spams.`
        );
      }
    } catch (err: any) {
      setErrorMsg(translateAuthError(err?.message));
    } finally {
      setResendingEmail(false);
    }
  };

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

  const validateRegistrationFields = (): string | null => {
    if (!email.trim() || !password) {
      return "Veuillez remplir l'adresse email et le mot de passe.";
    }
    if (password.length < 6) {
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    }
    if (!name.trim() || name.trim().length < 2) {
      return role === 'candidat'
        ? 'Veuillez saisir votre Nom et Prénom complets.'
        : 'Veuillez saisir la Raison Sociale / Nom de votre Entreprise.';
    }
    const cleanDigits = phone.replace(/\D/g, '');
    if (cleanDigits.length < 8) {
      return 'Veuillez saisir un numéro de Téléphone WhatsApp valide (ex: +237 6XX XX XX XX).';
    }
    if (!city.trim()) {
      return 'Veuillez sélectionner votre Ville.';
    }
    if (!sector.trim() || sector.trim().length < 2) {
      return role === 'candidat'
        ? 'Veuillez indiquer votre Spécialité / Métier.'
        : "Veuillez indiquer votre Secteur d'Activité.";
    }
    if (role === 'entreprise' && !verificationFile) {
      return "Pour valider votre entreprise, veuillez importer un justificatif officiel (RCCM, Patente, NIU ou Attestation).";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setPendingConfirmEmail(null);

    if (isSignUp) {
      const validationErr = validateRegistrationFields();
      if (validationErr) {
        setErrorMsg(validationErr);
        return;
      }
    } else if (!email.trim() || !password) {
      setErrorMsg("Veuillez remplir l'adresse email et le mot de passe.");
      return;
    }

    setIsSubmitting(true);
    if (isSignUp) setRegistrationInProgress(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const nowIso = new Date().toISOString();

      if (isSignUp) {
        const displayName = name.trim();
        const resolvedRole = isVerifiedSuperAdminEmail(cleanEmail) ? 'superadmin' : role;

        // 1. Try server-assisted auto-confirmed registration first, with seamless fallback to direct Supabase signUp
        let accessToken: string | null = null;
        let userId = '';

        const regRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            password,
            name: displayName,
            phone: phone.trim(),
            city,
            specialtyOrSector: sector.trim(),
            role: resolvedRole,
            rccmNumber: rccmNumber.trim(),
          }),
        }).catch(() => null);

        const regData = regRes ? await regRes.json().catch(() => null) : null;

        if (regRes?.status === 409 || regData?.code === 'email_exists') {
          setErrorMsg('Cet email est déjà inscrit. Veuillez vous connecter.');
          setIsSignUp(false);
          return;
        }

        if (regRes?.status === 400 && regData?.code === 'validation_error') {
          setErrorMsg(regData.message || 'Veuillez vérifier les informations saisies.');
          return;
        }

        if (regRes?.ok && regData?.success) {
          // Account created & confirmed on Supabase Auth -> sign in immediately (with brief retry for replication lag)
          let signInResult = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (signInResult.error || !signInResult.data.session) {
            await new Promise((r) => setTimeout(r, 450));
            signInResult = await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password,
            });
          }
          if (signInResult.error || !signInResult.data.session) {
            setInfoMsg('Compte créé avec succès ! Connectez-vous maintenant avec votre email et mot de passe.');
            setIsSignUp(false);
            return;
          }
          accessToken = signInResult.data.session.access_token;
          userId = signInResult.data.user.id;
        } else {
          // Seamless fallback to direct Supabase Auth client signUp (works even without server admin key or if API returned non-JSON)
          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              emailRedirectTo:
                typeof window !== 'undefined' ? `${window.location.origin}/#/accueil` : undefined,
              data: {
                name: displayName,
                role: resolvedRole,
                phone: phone.trim(),
                city,
                specialtyOrSector: sector.trim(),
                rccmNumber: rccmNumber.trim(),
                verificationStatus: resolvedRole === 'entreprise' ? 'unsubmitted' : undefined,
                createdAt: nowIso,
                lastLoginAt: nowIso,
                loginCount: 1,
              },
            },
          });

          if (signUpErr) {
            if (/already registered|already exists/i.test(signUpErr.message)) {
              setErrorMsg('Cet email est déjà inscrit. Veuillez vous connecter.');
              setIsSignUp(false);
              return;
            }
            throw new Error(translateAuthError(signUpErr.message));
          }

          // Supabase returns empty identities array when email already exists with confirmation enabled
          if (
            signUpData.user &&
            Array.isArray(signUpData.user.identities) &&
            signUpData.user.identities.length === 0
          ) {
            setErrorMsg('Cet email est déjà inscrit. Veuillez vous connecter.');
            setIsSignUp(false);
            return;
          }

          if (!signUpData.session) {
            setPendingConfirmEmail(cleanEmail);
            setInfoMsg(
              resolvedRole === 'entreprise'
                ? 'Inscription enregistrée ! Confirmez votre email via le lien reçu dans votre boîte mail (ou spams), puis connectez-vous pour transmettre votre justificatif entreprise.'
                : 'Inscription enregistrée ! Ouvrez le lien de confirmation reçu dans votre boîte mail (ou vos spams), puis connectez-vous.'
            );
            setIsSignUp(false);
            return;
          }

          accessToken = signUpData.session.access_token;
          userId = signUpData.user?.id || '';
        }

        // 2. Upload mandatory official verification document for Entreprise accounts
        let verificationMeta: {
          verificationStatus?: 'pending' | 'approved' | 'rejected' | 'unsubmitted';
          verificationDocUrl?: string;
          verificationDocName?: string;
        } = {};

        if (resolvedRole === 'entreprise' && verificationFile && accessToken) {
          const formData = new FormData();
          formData.append('verificationDoc', verificationFile);
          formData.append('companyName', displayName);
          formData.append('phone', phone.trim());
          formData.append('city', city);
          formData.append('sector', sector.trim());
          formData.append('rccmNumber', rccmNumber.trim());

          const uploadRes = await fetch('/api/company-verification/upload', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            body: formData,
          }).catch(() => null);
          const uploadData = uploadRes ? await uploadRes.json().catch(() => null) : null;
          if (uploadRes?.ok && uploadData?.success) {
            verificationMeta = {
              verificationStatus: 'pending',
              verificationDocUrl: uploadData.verification?.docUrl || '',
              verificationDocName: uploadData.verification?.docOriginalName || verificationFile.name,
            };
          } else {
            // Do not block already-created account; user can re-upload from Enterprise Dashboard
            verificationMeta = {
              verificationStatus: 'unsubmitted',
            };
          }
        }

        const userData: UserProfile = {
          id: userId,
          name: displayName,
          email: cleanEmail,
          role: resolvedRole,
          phone: phone.trim(),
          city,
          specialtyOrSector: sector.trim(),
          avatarUrl: '',
          rccmNumber: rccmNumber.trim() || '',
          createdAt: nowIso,
          lastLoginAt: nowIso,
          loginCount: 1,
          ...verificationMeta,
        };

        // Best-effort sync to backend track-login & Supabase `profiles` table
        if (accessToken) {
          fetch('/api/auth/track-login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              name: displayName,
              role: resolvedRole,
              phone: phone.trim(),
              city,
              specialtyOrSector: sector.trim(),
            }),
          }).catch(() => {});
        }

        supabase
          .from('profiles')
          .upsert(
            {
              id: userId,
              name: displayName,
              email: cleanEmail,
              role: resolvedRole,
              phone: phone.trim(),
              city,
              specialty_or_sector: sector.trim(),
              rccm_number: rccmNumber.trim() || null,
              verification_status: verificationMeta.verificationStatus || null,
              created_at: nowIso,
              last_login_at: nowIso,
              login_count: 1,
            },
            { onConflict: 'id' }
          )
          .then(() => {}, () => {});

        localStorage.setItem('mboko_jobs_user', JSON.stringify(userData));
        onLoginSuccess(userData);
        onClose();
      } else {
        // STRICT LOGIN: only previously registered Supabase accounts can sign in
        const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInErr || !signInData.session || !signInData.user) {
          const msg = signInErr?.message || '';
          if (/email not confirmed/i.test(msg)) {
            setPendingConfirmEmail(cleanEmail);
          }
          setErrorMsg(translateAuthError(msg));
          return;
        }

        const sbUser = signInData.user;
        const accessToken = signInData.session.access_token;
        const meta = (sbUser.user_metadata || {}) as Record<string, any>;

        const [meRes, trackRes] = await Promise.all([
          fetch('/api/company-verification/me', {
            headers: { Authorization: `Bearer ${accessToken}` },
          })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch('/api/auth/track-login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({}),
          })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);

        const isAdmin = isVerifiedSuperAdminEmail(sbUser.email) || Boolean(meRes?.isSuperAdmin);
        const tracked = trackRes?.profile || {};

        const userData: UserProfile = {
          id: sbUser.id,
          name:
            tracked.name ||
            meta.name ||
            sbUser.email?.split('@')[0] ||
            (isAdmin ? 'Super Admin Mboko' : 'Utilisateur Mboko'),
          email: sbUser.email || cleanEmail,
          role: isAdmin
            ? 'superadmin'
            : tracked.role === 'entreprise' || meta.role === 'entreprise'
              ? 'entreprise'
              : 'candidat',
          phone: tracked.phone || meta.phone || '',
          city: tracked.city || meta.city || 'Douala',
          specialtyOrSector: tracked.specialtyOrSector || meta.specialtyOrSector || '',
          avatarUrl: meta.avatarUrl || '',
          rccmNumber: tracked.rccmNumber || meta.rccmNumber || '',
          createdAt: tracked.createdAt || meta.createdAt || sbUser.created_at || nowIso,
          lastLoginAt: tracked.lastLoginAt || nowIso,
          loginCount: typeof tracked.loginCount === 'number' ? tracked.loginCount : 1,
          verificationStatus: tracked.verificationStatus || meta.verificationStatus,
          verificationNote: tracked.verificationNote || meta.verificationNote || '',
        };

        if (meRes?.verification) {
          userData.verificationStatus = meRes.verification.status;
          userData.verificationDocUrl = meRes.verification.docUrl;
          userData.verificationDocName = meRes.verification.docOriginalName;
          userData.verificationNote = meRes.verification.reviewNote || '';
          userData.rccmNumber = meRes.verification.rccmNumber || userData.rccmNumber || '';
        } else if (userData.role === 'entreprise' && !userData.verificationStatus) {
          userData.verificationStatus = 'unsubmitted';
        }

        localStorage.setItem('mboko_jobs_user', JSON.stringify(userData));
        onLoginSuccess(userData);
        onClose();
      }
    } catch (err: any) {
      console.error('Supabase Auth error:', err);
      setErrorMsg(translateAuthError(err?.message));
    } finally {
      setRegistrationInProgress(false);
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
                ? 'Inscription sécurisée sur le réseau emploi vérifié au Cameroun'
                : 'Connectez-vous avec votre compte inscrit (Candidat, Entreprise ou Admin)'}
            </p>
          </div>

          {/* Role selector tab (visible on registration to pick Candidat vs Entreprise) */}
          {isSignUp && (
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
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl text-center space-y-2">
              <p>{errorMsg}</p>
              {pendingConfirmEmail && (
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  disabled={resendingEmail}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 hover:bg-red-100/60 text-red-700 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                >
                  {resendingEmail ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  <span>Renvoyer l'email de confirmation</span>
                </button>
              )}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
              {pendingConfirmEmail && (
                <div className="pl-6">
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={resendingEmail}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-200 hover:bg-emerald-100/60 text-emerald-800 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    {resendingEmail ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Mail className="w-3.5 h-3.5" />
                    )}
                    <span>Renvoyer le lien de confirmation</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isSignUp && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {role === 'candidat' ? 'Nom et Prénom *' : 'Raison Sociale / Nom Entreprise *'}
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
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Adresse Email *
              </label>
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
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mot de Passe *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="•••••••• (min. 6 caractères)"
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
                      Téléphone WhatsApp *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+237 6..."
                        required
                        className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Ville *</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                        className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition appearance-none cursor-pointer"
                      >
                        <option value="Douala">Douala</option>
                        <option value="Yaoundé">Yaoundé</option>
                        <option value="Garoua">Garoua</option>
                        <option value="Bafoussam">Bafoussam</option>
                        <option value="Bamenda">Bamenda</option>
                        <option value="Kribi">Kribi</option>
                        <option value="Limbé">Limbé</option>
                        <option value="Maroua">Maroua</option>
                        <option value="Ngaoundéré">Ngaoundéré</option>
                        <option value="Bertoua">Bertoua</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {role === 'candidat' ? 'Spécialité / Métier *' : "Secteur d'Activité *"}
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      required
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
          </form>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorMsg('');
                setInfoMsg('');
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
