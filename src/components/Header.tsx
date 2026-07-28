import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Briefcase, 
  Menu, 
  X, 
  FileCheck, 
  Building2, 
  Globe, 
  Calendar, 
  Sparkles, 
  BookOpen, 
  Info, 
  PhoneCall, 
  User, 
  LogOut, 
  LogIn,
  ChevronDown,
  Award,
  Layers
} from 'lucide-react';
import { UserProfile } from './AuthModal';
import logoImg from '../assets/images/mboko_jobs_logo_1785221201633.jpg';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  activeTab, 
  setActiveTab, 
  currentUser, 
  onOpenAuth, 
  onLogout 
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>('opportunites');

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 15) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (id: string) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
    setActiveDropdown(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isGroupActive = (ids: string[]) => ids.includes(activeTab);

  return (
    <header 
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled 
          ? 'bg-white/85 backdrop-blur-2xl shadow-xl shadow-slate-900/5 border-b border-emerald-500/20 py-2.5' 
          : 'bg-white/95 backdrop-blur-xl border-b border-slate-200/80 py-3.5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Real Brand PNG Logo */}
          <div 
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3 cursor-pointer group shrink-0"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl overflow-hidden p-0.5 bg-gradient-to-br from-emerald-500 to-orange-500 shadow-md shadow-orange-500/20 group-hover:scale-105 transition-transform">
              <img 
                src={logoImg} 
                alt="Mboko Jobs Logo" 
                className="w-full h-full object-cover rounded-[14px]"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-sans">
                  MBOKO <span className="text-orange-500">JOBS</span>
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-emerald-700 font-semibold tracking-wide hidden sm:block">
                Passerelle Emploi & RH Cameroun
              </p>
            </div>
          </div>

          {/* Clean Grouped Dropdown Navigation Bar (Desktop & Tablet) */}
          <nav className="hidden md:flex items-center space-x-1.5 bg-slate-50/90 p-1.5 rounded-2xl border border-slate-200/80 backdrop-blur-md shadow-xs relative">
            
            {/* 1. Accueil */}
            <button
              onClick={() => handleNavClick('home')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'home'
                  ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/25'
                  : 'text-slate-700 hover:text-orange-600 hover:bg-orange-50/80'
              }`}
            >
              <Briefcase className={`w-3.5 h-3.5 ${activeTab === 'home' ? 'text-white' : 'text-slate-500'}`} />
              <span>Accueil</span>
            </button>

            {/* 2. Sub-tab Dropdown: Opportunités (Annonces, Concours, CV) */}
            <div 
              className="relative"
              onMouseEnter={() => setActiveDropdown('opportunites')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                onClick={() => setActiveDropdown(activeDropdown === 'opportunites' ? null : 'opportunites')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  isGroupActive(['annonces-concours', 'admission', 'conseils'])
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/80'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                <span>Opportunités</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${activeDropdown === 'opportunites' ? 'rotate-180 text-white' : 'text-slate-400'}`} />
              </button>

              <AnimatePresence>
                {activeDropdown === 'opportunites' && (
                  <motion.div 
                    initial={{ opacity: 0, y: -12, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-full left-0 mt-2.5 w-72 bg-white/95 backdrop-blur-2xl border border-emerald-400/40 ring-1 ring-emerald-500/20 rounded-2xl shadow-2xl shadow-emerald-950/15 p-3 z-50 text-xs font-bold space-y-1.5 overflow-hidden"
                  >
                    <button
                      onClick={() => handleNavClick('annonces-concours')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'annonces-concours' ? 'bg-orange-50 text-orange-600 font-extrabold border border-orange-200' : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <Sparkles className="w-4 h-4 text-orange-500 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Annonces d'Emploi</div>
                        <div className="text-[10px] text-slate-500 font-normal">Offres PME & Entreprises au Cameroun</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('annonces-concours')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'annonces-concours' ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200' : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Concours Administratifs</div>
                        <div className="text-[10px] text-slate-500 font-normal">Arrêtés MINFOPRA, ENAM, Police & Armée</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('admission')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'admission' ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200' : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <FileCheck className="w-4 h-4 text-orange-500 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Déposer mon CV (Admission)</div>
                        <div className="text-[10px] text-slate-500 font-normal">Passerelle directe vers les recruteurs</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('conseils')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'conseils' ? 'bg-orange-50 text-orange-600 font-extrabold border border-orange-200' : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Conseils Carrière</div>
                        <div className="text-[10px] text-slate-500 font-normal">Guides CV, entretiens & salaires</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 3. Sub-tab Dropdown: Recruteurs & PME */}
            <div 
              className="relative"
              onMouseEnter={() => setActiveDropdown('pme')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                onClick={() => setActiveDropdown(activeDropdown === 'pme' ? null : 'pme')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  isGroupActive(['demandes-entreprises', 'visibilite', 'services', 'evenements'])
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Espace PME & RH</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <AnimatePresence>
                {activeDropdown === 'pme' && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.95 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="absolute top-full left-0 mt-1 w-60 bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl shadow-2xl p-2 z-50 text-xs font-bold space-y-1"
                  >
                    <button
                      onClick={() => handleNavClick('demandes-entreprises')}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'demandes-entreprises' ? 'bg-emerald-50 text-emerald-700 font-extrabold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Chercher du Personnel</div>
                        <div className="text-[10px] text-slate-500 font-normal">Exprimer un besoin en 2 min</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('visibilite')}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'visibilite' ? 'bg-orange-50 text-orange-600 font-extrabold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Globe className="w-4 h-4 text-orange-500 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Mini-sites Vitrines PME</div>
                        <div className="text-[10px] text-slate-500 font-normal">Présence web pour entreprises</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('services')}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'services' ? 'bg-emerald-50 text-emerald-700 font-extrabold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Nos Services RH</div>
                        <div className="text-[10px] text-slate-500 font-normal">Accompagnement de proximité</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('evenements')}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'evenements' ? 'bg-orange-50 text-orange-600 font-extrabold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Événements Pro & Forums</div>
                        <div className="text-[10px] text-slate-500 font-normal">Job datings et salons</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 4. Sub-tab Dropdown: À propos & Contact */}
            <div 
              className="relative"
              onMouseEnter={() => setActiveDropdown('info')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                onClick={() => setActiveDropdown(activeDropdown === 'info' ? null : 'info')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  isGroupActive(['a-propos', 'contact'])
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                    : 'text-slate-700 hover:text-orange-600 hover:bg-orange-50/80'
                }`}
              >
                <Info className="w-3.5 h-3.5 text-slate-500" />
                <span>Info & Contact</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${activeDropdown === 'info' ? 'rotate-180 text-white' : 'text-slate-400'}`} />
              </button>

              <AnimatePresence>
                {activeDropdown === 'info' && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.95 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="absolute top-full right-0 mt-1 w-52 bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl shadow-2xl p-2 z-50 text-xs font-bold space-y-1"
                  >
                    <button
                      onClick={() => handleNavClick('a-propos')}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'a-propos' ? 'bg-orange-50 text-orange-600 font-extrabold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Info className="w-4 h-4 text-slate-500 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">À propos de nous</div>
                        <div className="text-[10px] text-slate-500 font-normal">Mission, FAQ & vision</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('contact')}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'contact' ? 'bg-emerald-50 text-emerald-700 font-extrabold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <PhoneCall className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Contact & Support</div>
                        <div className="text-[10px] text-slate-500 font-normal">Yaoundé, Douala & WhatsApp</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </nav>

          {/* User Auth Action Button (Desktop & Tablet) */}
          <div className="hidden lg:flex items-center gap-2">
            {currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-2xl text-xs font-bold transition cursor-pointer"
                >
                  <img
                    src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-full object-cover border border-emerald-500"
                  />
                  <div className="text-left">
                    <span className="block text-slate-900 font-extrabold text-xs truncate max-w-[110px]">
                      {currentUser.name}
                    </span>
                    <span className="block text-[10px] text-emerald-700 font-extrabold uppercase">
                      {currentUser.role}
                    </span>
                  </div>
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 text-xs font-bold space-y-1">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-slate-500 text-[10px]">Connecté en tant que</p>
                      <p className="text-slate-900 truncate">{currentUser.email}</p>
                    </div>
                    <button
                      onClick={() => handleNavClick('admission')}
                      className="w-full text-left px-3 py-2 text-slate-700 hover:bg-orange-50 hover:text-orange-600 rounded-xl transition"
                    >
                      Mon Espace CV
                    </button>
                    {onLogout && (
                      <button
                        onClick={() => {
                          onLogout();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 rounded-xl transition flex items-center gap-2"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Se déconnecter
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="py-2.5 px-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-2xl text-xs shadow-md shadow-orange-500/20 hover:scale-105 active:scale-95 transition flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Connexion / Inscription</span>
              </button>
            )}
          </div>

          {/* Mobile menu trigger */}
          <div className="md:hidden flex items-center gap-2">
            {!currentUser ? (
              <button
                onClick={onOpenAuth}
                className="bg-gradient-to-r from-orange-500 to-orange-600 text-white font-extrabold text-xs px-3 py-2 rounded-xl shadow-md active:scale-95 transition flex items-center gap-1"
              >
                <User className="w-3.5 h-3.5" /> Connexion
              </button>
            ) : (
              <span className="text-xs font-extrabold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-xl">
                {currentUser.name.split(' ')[0]}
              </span>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-700 hover:text-orange-600 hover:bg-orange-50/80 border border-slate-200/80 cursor-pointer"
              aria-label="Menu principal"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-2xl border-b border-slate-200/90 px-4 pt-3 pb-6 space-y-3 animate-in slide-in-from-top duration-200 shadow-2xl max-h-[85vh] overflow-y-auto">
          <div className="p-2 text-xs text-orange-600 font-extrabold border-b border-slate-100 flex items-center justify-between">
            <span>Menu Mboko Jobs Cameroun</span>
            {currentUser && (
              <button onClick={onLogout} className="text-red-600 font-bold flex items-center gap-1">
                <LogOut className="w-3 h-3" /> Déconnexion
              </button>
            )}
          </div>
           {/* 1. Accueil */}
          <div className="space-y-1">
            <button
              onClick={() => handleNavClick('home')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'home' ? 'bg-orange-500 text-white shadow-md' : 'text-slate-800 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Briefcase className="w-4 h-4" /> 
                <span>Accueil</span>
              </div>
            </button>
          </div>

          {/* 2. Accordion: Opportunités */}
          <div className="pt-2 border-t border-slate-100 space-y-1">
            <button
              onClick={() => setMobileAccordion(mobileAccordion === 'opportunites' ? null : 'opportunites')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                isGroupActive(['annonces-concours', 'admission', 'conseils'])
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'text-slate-800 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-orange-500" />
                <span>Opportunités</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${mobileAccordion === 'opportunites' ? 'rotate-180 text-emerald-600' : ''}`} />
            </button>

            <AnimatePresence initial={false}>
              {mobileAccordion === 'opportunites' && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="overflow-hidden pl-2.5 space-y-1 border-l-2 border-emerald-500/30 my-1"
                >
                  <button
                    onClick={() => handleNavClick('annonces-concours')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'annonces-concours' ? 'bg-orange-500 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                    <div>
                      <div>Annonces d'Emploi</div>
                      <div className="text-[10px] opacity-80 font-normal">Offres vérifiées PME</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleNavClick('annonces-concours')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'annonces-concours' ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <div>
                      <div>Concours Administratifs</div>
                      <div className="text-[10px] opacity-80 font-normal">Arrêtés MINFOPRA / ENAM</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleNavClick('admission')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'admission' ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <FileCheck className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <div>
                      <div>Déposer mon CV (Admission)</div>
                      <div className="text-[10px] opacity-80 font-normal">Cvthèque directe</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleNavClick('conseils')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'conseils' ? 'bg-orange-500 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <div>
                      <div>Conseils Carrière</div>
                      <div className="text-[10px] opacity-80 font-normal">Guides & astuces RH</div>
                    </div>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3. Accordion: Entreprises & PME */}
          <div className="pt-2 border-t border-slate-100 space-y-1">
            <button
              onClick={() => setMobileAccordion(mobileAccordion === 'pme' ? null : 'pme')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                isGroupActive(['demandes-entreprises', 'visibilite', 'services', 'evenements'])
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-800 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
                <span>Espace PME & RH</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${mobileAccordion === 'pme' ? 'rotate-180 text-orange-500' : ''}`} />
            </button>

            <AnimatePresence initial={false}>
              {mobileAccordion === 'pme' && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="overflow-hidden pl-2.5 space-y-1 border-l-2 border-slate-400/30 my-1"
                >
                  <button
                    onClick={() => handleNavClick('demandes-entreprises')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'demandes-entreprises' ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <div>
                      <div>Chercher du personnel</div>
                      <div className="text-[10px] opacity-80 font-normal">Besoins RH en 2 min</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleNavClick('visibilite')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'visibilite' ? 'bg-orange-500 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <div>
                      <div>Mini-sites Vitrines PME</div>
                      <div className="text-[10px] opacity-80 font-normal">Présence web locale</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleNavClick('services')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'services' ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <div>
                      <div>Nos Services RH</div>
                      <div className="text-[10px] opacity-80 font-normal">Rédaction & coaching</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleNavClick('evenements')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'evenements' ? 'bg-orange-500 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <div>
                      <div>Événements Pro</div>
                      <div className="text-[10px] opacity-80 font-normal">Job datings & salons</div>
                    </div>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 4. Accordion: Info & Contact */}
          <div className="pt-2 border-t border-slate-100 space-y-1">
            <button
              onClick={() => setMobileAccordion(mobileAccordion === 'info' ? null : 'info')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                isGroupActive(['a-propos', 'contact'])
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-800 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-slate-500" />
                <span>Info & Contact</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${mobileAccordion === 'info' ? 'rotate-180 text-orange-200' : ''}`} />
            </button>

            <AnimatePresence initial={false}>
              {mobileAccordion === 'info' && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="overflow-hidden pl-2.5 space-y-1 border-l-2 border-orange-400/30 my-1"
                >
                  <button
                    onClick={() => handleNavClick('a-propos')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'a-propos' ? 'bg-orange-500 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <div>
                      <div>À propos de nous</div>
                      <div className="text-[10px] opacity-80 font-normal">Mission & FAQ</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleNavClick('contact')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                      activeTab === 'contact' ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <div>
                      <div>Contact & Support</div>
                      <div className="text-[10px] opacity-80 font-normal">Yaoundé, Douala & WhatsApp</div>
                    </div>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </header>
  );
};
