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
  ShieldCheck,
  Sparkles
} from 'lucide-react';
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

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Veuillez remplir l\'adresse email et le mot de passe.');
      return;
    }

    const userData: UserProfile = {
      id: `usr-${Date.now()}`,
      name: name.trim() || (role === 'candidat' ? 'Candidat Mboko' : 'PME Partenaire'),
      email,
      role,
      phone,
      city,
      specialtyOrSector: sector || (role === 'candidat' ? 'Gestion & RH' : 'Services & Commerce'),
      avatarUrl: role === 'candidat' 
        ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
        : 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80'
    };

    localStorage.setItem('mboko_jobs_user', JSON.stringify(userData));
    onLoginSuccess(userData);
    onClose();
  };

  const handleDemoLogin = (demoRole: 'candidat' | 'entreprise') => {
    const demoUser: UserProfile = demoRole === 'candidat' ? {
      id: 'demo-cand-1',
      name: 'Ekani Samuel',
      email: 'samuel.ekani@gmail.com',
      role: 'candidat',
      phone: '+237 699 00 11 22',
      city: 'Yaoundé',
      specialtyOrSector: 'Informatique & Télécoms',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
    } : {
      id: 'demo-ent-1',
      name: 'Kumba Tech Solutions',
      email: 'recrutement@kumbatech.cm',
      role: 'entreprise',
      phone: '+237 677 33 44 55',
      city: 'Douala',
      specialtyOrSector: 'Technologies & Ingénierie',
      avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80'
    };

    localStorage.setItem('mboko_jobs_user', JSON.stringify(demoUser));
    onLoginSuccess(demoUser);
    onClose();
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
            <div className="w-12 h-12 rounded-2xl overflow-hidden p-0.5 bg-gradient-to-br from-emerald-500 to-orange-500 shadow-md mx-auto mb-2">
              <img src={logoImg} alt="Mboko Jobs" className="w-full h-full object-cover rounded-[14px]" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-extrabold border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Espace Sécurisé Mboko Jobs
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
              className="w-full py-3 px-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-lg shadow-orange-500/25 transition flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <span>{isSignUp ? 'Finaliser l\'Inscription' : 'Se Connecter'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Connections */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-[11px] text-center font-bold text-slate-500 uppercase tracking-wider">
              Accès Démo Rapide
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('candidat')}
                className="py-2 px-3 bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 rounded-xl text-[11px] font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-500" /> Démo Candidat
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('entreprise')}
                className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-[11px] font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Démo Recruteur
              </button>
            </div>
          </div>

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
