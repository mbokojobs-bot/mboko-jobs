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
  BookOpen,
  Info,
  PhoneCall,
  User,
  LogOut,
  LogIn,
  ChevronDown,
  Award,
  Bell,
  BellRing,
  Mail,
  Check,
  Compass,
  ClipboardCheck,
  AlertCircle,
  LayoutDashboard,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { UserProfile } from './AuthModal';
import { useAuth } from '../context/AuthContext';
import {
  getCurrentPushStatus,
  getCurrentBrowserPushSubscription,
  subscribeToSystemPush,
  unsubscribeFromSystemPush,
  showInstantLocalNotification,
  PushStatus,
} from '../lib/pushNotifications';
import { APP_IMAGES, handleImageFallback } from '../lib/images';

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
  onLogout,
}) => {
  const { getIdToken } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>('opportunites');

  // Notification system state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; title: string; category: string; summary: string; date: string; read?: boolean }>
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [subscribeEmailInput, setSubscribeEmailInput] = useState('');
  const [subscribeStatus, setSubscribeStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pushStatus, setPushStatus] = useState<PushStatus>('default');
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState<string | null>(null);

  useEffect(() => {
    getCurrentPushStatus().then(setPushStatus);
  }, [notifOpen, currentUser]);

  const handleToggleSystemPush = async () => {
    setPushBusy(true);
    setPushMessage(null);
    if (pushStatus === 'subscribed') {
      await unsubscribeFromSystemPush();
      setPushStatus(await getCurrentPushStatus());
      setPushMessage('Notifications appareil désactivées.');
    } else {
      const idToken = await getIdToken();
      const res = await subscribeToSystemPush({
        idToken,
        role: currentUser?.role || 'candidat',
        userUid: currentUser?.id || null,
        userEmail: currentUser?.email || null,
      });
      setPushStatus(res.status);
      setPushMessage(res.message);
    }
    setPushBusy(false);
  };

  const handleTestSystemPush = async () => {
    setPushBusy(true);
    setPushMessage(null);
    try {
      const idToken = await getIdToken();
      let subscription = await getCurrentBrowserPushSubscription();
      if (!subscription) {
        const syncRes = await subscribeToSystemPush({
          idToken,
          role: currentUser?.role || 'candidat',
          userUid: currentUser?.id || null,
          userEmail: currentUser?.email || null,
          silentWelcome: true,
        });
        setPushStatus(syncRes.status);
        subscription = syncRes.subscription || null;
      }
      if (idToken && subscription) {
        const res = await fetch('/api/push/test', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ subscription }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.sent > 0) {
          setPushMessage('Notification Push envoyée dans la barre de votre appareil.');
          setPushBusy(false);
          return;
        }
      }
      const shown = await showInstantLocalNotification(
        'Mboko Jobs — Test Alerte',
        "Vos notifications en haut de l'écran fonctionnent parfaitement."
      );
      setPushMessage(
        shown
          ? 'Notification de test affichée sur votre appareil.'
          : 'Autorisez les notifications ci-dessus pour recevoir le test.'
      );
    } catch {
      setPushMessage("Impossible d'envoyer la notification test.");
    } finally {
      setPushBusy(false);
    }
  };

  useEffect(() => {
    fetch('/api/notifications')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.success && Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount || data.notifications.length);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubscribeAlerts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscribeEmailInput || !subscribeEmailInput.includes('@')) return;
    setSubscribeStatus(null);
    try {
      const res = await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: subscribeEmailInput }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.success) {
        setSubscribeStatus({ ok: true, text: 'Abonné(e) avec succès aux alertes.' });
        setSubscribeEmailInput('');
      } else {
        setSubscribeStatus({
          ok: false,
          text: data?.message || "Impossible d'enregistrer votre email.",
        });
      }
    } catch {
      setSubscribeStatus({ ok: false, text: 'Erreur de connexion au serveur.' });
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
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
      className={`sticky top-0 z-50 transition-all duration-300 bg-white/90 backdrop-blur-[16px] border-b border-emerald-500/25 shadow-sm ${
        scrolled ? 'py-2' : 'py-3'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Official Circular Emblem Logo */}
          <div
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3 cursor-pointer group shrink-0 py-1"
          >
            <motion.div
              layoutId="app-header-logo-image"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden p-0.5 bg-gradient-to-tr from-emerald-600 via-emerald-500 to-emerald-800 shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform shrink-0"
            >
              <img
                src={APP_IMAGES.logo}
                alt="Mboko Jobs Logo"
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                onError={(e) => handleImageFallback(e, APP_IMAGES.logo)}
                className="w-full h-full object-cover rounded-full"
              />
            </motion.div>
            <div>
              <div className="flex items-center gap-1.5">
                <motion.span
                  layoutId="app-header-brand-title"
                  className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-sans"
                >
                  MBOKO <span className="text-emerald-600">JOBS</span>
                </motion.span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-emerald-700 font-bold tracking-wide hidden sm:block">
                Emploi & Recrutement au Cameroun
              </p>
            </div>
          </div>

          {/* Desktop Grouped Navigation Bar */}
          <nav className="hidden lg:flex items-center space-x-1.5 bg-slate-50/90 p-1.5 rounded-2xl border border-slate-200/80 backdrop-blur-md shadow-xs relative">
            {/* 1. Accueil */}
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => handleNavClick('home')}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'home'
                  ? 'bg-emerald-600 text-white neon-emerald-btn'
                  : 'text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/80'
              }`}
            >
              <Briefcase className={`w-4 h-4 ${activeTab === 'home' ? 'text-white' : 'text-emerald-600'}`} />
              <span>Accueil</span>
            </motion.button>

            {/* 2. Offres & Concours */}
            <div
              className="relative"
              onMouseEnter={() => setActiveDropdown('opportunites')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveDropdown(activeDropdown === 'opportunites' ? null : 'opportunites')}
                className={`flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-extrabold transition-all duration-200 cursor-pointer group ${
                  isGroupActive(['annonces-concours', 'admission', 'conseils'])
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/80'
                }`}
              >
                <Compass
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isGroupActive(['annonces-concours', 'admission', 'conseils'])
                      ? 'text-white'
                      : 'text-emerald-600'
                  }`}
                />
                <span>Offres</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    activeDropdown === 'opportunites'
                      ? 'rotate-180'
                      : ''
                  } ${
                    isGroupActive(['annonces-concours', 'admission', 'conseils'])
                      ? 'text-white'
                      : 'text-slate-400 group-hover:text-emerald-600'
                  }`}
                />
              </motion.button>

              <AnimatePresence>
                {activeDropdown === 'opportunites' && (
                  <motion.div
                    initial={{ opacity: 0, y: -12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-full left-0 mt-2 w-80 bg-white/95 backdrop-blur-[16px] border border-emerald-500/25 ring-1 ring-emerald-500/15 rounded-2xl shadow-2xl shadow-slate-900/10 p-2.5 z-50 text-xs font-bold space-y-1 overflow-hidden"
                  >
                    <button
                      onClick={() => handleNavClick('annonces-concours')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'annonces-concours'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold text-xs">Annonces d'Emploi</div>
                        <div className="text-[10px] text-slate-500 font-normal">Offres PME & Entreprises au Cameroun</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('annonces-concours')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'annonces-concours'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold text-xs">Concours Administratifs</div>
                        <div className="text-[10px] text-slate-500 font-normal">Arrêtés MINFOPRA, ENAM, Police & Armée</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('admission')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'admission'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold text-xs">Déposer mon CV (Admission)</div>
                        <div className="text-[10px] text-slate-500 font-normal">Accès direct auprès des recruteurs</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('conseils')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'conseils'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <BookOpen className="w-4 h-4 text-slate-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold text-xs">Conseils Carrière</div>
                        <div className="text-[10px] text-slate-500 font-normal">Guides CV, entretiens & salaires</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 3. Espace PME & RH */}
            <div
              className="relative"
              onMouseEnter={() => setActiveDropdown('pme')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveDropdown(activeDropdown === 'pme' ? null : 'pme')}
                className={`flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-extrabold transition-all duration-200 cursor-pointer group ${
                  isGroupActive(['demandes-entreprises', 'visibilite', 'services', 'evenements'])
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/80'
                }`}
              >
                <Building2
                  className={`w-4 h-4 ${
                    isGroupActive(['demandes-entreprises', 'visibilite', 'services', 'evenements'])
                      ? 'text-white'
                      : 'text-emerald-600'
                  }`}
                />
                <span>Espace PME & RH</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    activeDropdown === 'pme' ? 'rotate-180' : ''
                  } ${
                    isGroupActive(['demandes-entreprises', 'visibilite', 'services', 'evenements'])
                      ? 'text-white'
                      : 'text-slate-400 group-hover:text-emerald-600'
                  }`}
                />
              </motion.button>

              <AnimatePresence>
                {activeDropdown === 'pme' && (
                  <motion.div
                    initial={{ opacity: 0, y: -12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-full left-0 mt-2 w-72 bg-white/95 backdrop-blur-[16px] border border-emerald-500/25 ring-1 ring-emerald-500/15 rounded-2xl shadow-2xl shadow-slate-900/10 p-2.5 z-50 text-xs font-bold space-y-1"
                  >
                    <button
                      onClick={() => handleNavClick('demandes-entreprises')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'demandes-entreprises'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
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
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'visibilite'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Mini-sites Vitrines PME</div>
                        <div className="text-[10px] text-slate-500 font-normal">Présence web pour entreprises</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('services')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'services'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Nos Services RH</div>
                        <div className="text-[10px] text-slate-500 font-normal">Accompagnement de proximité</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('evenements')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'evenements'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <Calendar className="w-4 h-4 text-slate-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">Événements Pro & Forums</div>
                        <div className="text-[10px] text-slate-500 font-normal">Job datings et salons</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 4. Info & Contact */}
            <div
              className="relative"
              onMouseEnter={() => setActiveDropdown('info')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveDropdown(activeDropdown === 'info' ? null : 'info')}
                className={`flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-extrabold transition-all duration-200 cursor-pointer group ${
                  isGroupActive(['a-propos', 'contact'])
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/80'
                }`}
              >
                <Info
                  className={`w-4 h-4 ${
                    isGroupActive(['a-propos', 'contact']) ? 'text-white' : 'text-emerald-600'
                  }`}
                />
                <span>Info & Contact</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    activeDropdown === 'info' ? 'rotate-180' : ''
                  } ${
                    isGroupActive(['a-propos', 'contact'])
                      ? 'text-white'
                      : 'text-slate-400 group-hover:text-emerald-600'
                  }`}
                />
              </motion.button>

              <AnimatePresence>
                {activeDropdown === 'info' && (
                  <motion.div
                    initial={{ opacity: 0, y: -12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-full right-0 mt-2 w-60 bg-white/95 backdrop-blur-[16px] border border-emerald-500/25 ring-1 ring-emerald-500/15 rounded-2xl shadow-2xl shadow-slate-900/10 p-2.5 z-50 text-xs font-bold space-y-1"
                  >
                    <button
                      onClick={() => handleNavClick('a-propos')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'a-propos'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
                      }`}
                    >
                      <Info className="w-4 h-4 text-slate-600 shrink-0" />
                      <div>
                        <div className="text-slate-900 font-extrabold">À propos de nous</div>
                        <div className="text-[10px] text-slate-500 font-normal">Mission, FAQ & vision</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('contact')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        activeTab === 'contact'
                          ? 'bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200'
                          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-700'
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

          {/* User Auth Action & Notification Bell Button (Desktop) */}
          <div className="hidden lg:flex items-center gap-2.5">
            <div className="relative">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setUnreadCount(0);
                }}
                className="relative p-2.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 border border-slate-200/90 rounded-2xl transition cursor-pointer flex items-center justify-center"
                aria-label="Notifications et alertes"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-black text-white shadow-md shadow-emerald-600/30 tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </motion.button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 mt-3 w-80 sm:w-96 bg-white/95 backdrop-blur-2xl border border-emerald-500/20 ring-1 ring-emerald-500/10 rounded-3xl shadow-2xl p-4 z-50 text-xs font-bold space-y-3"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <BellRing className="w-4 h-4 text-emerald-600" />
                        <span className="text-slate-900 font-black text-sm">Alertes Emploi</span>
                      </div>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                        aria-label="Fermer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* System-level Mobile / Desktop Push Toggle */}
                    <div className="bg-slate-50 border border-emerald-500/25 neon-emerald-ring rounded-2xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] text-slate-900 font-bold flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Alertes directes sur l'appareil</span>
                        </p>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            pushStatus === 'subscribed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : pushStatus === 'denied'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {pushStatus === 'subscribed'
                            ? 'Actif'
                            : pushStatus === 'denied'
                            ? 'Bloqué'
                            : 'Inactif'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-normal leading-snug">
                        Recevez les offres et validations dans la barre de notification du téléphone, même hors de l'appli.
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleToggleSystemPush}
                          disabled={pushBusy || pushStatus === 'unsupported' || pushStatus === 'denied'}
                          className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                            pushStatus === 'subscribed'
                              ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white neon-emerald-btn'
                          }`}
                        >
                          {pushBusy
                            ? 'Traitement...'
                            : pushStatus === 'subscribed'
                            ? 'Désactiver'
                            : 'Activer (type WhatsApp)'}
                        </button>
                        {pushStatus === 'subscribed' && (
                          <button
                            type="button"
                            onClick={handleTestSystemPush}
                            disabled={pushBusy}
                            className="py-1.5 px-2.5 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                          >
                            Tester
                          </button>
                        )}
                      </div>
                      {pushMessage && (
                        <p className="text-[10px] text-emerald-700 font-semibold">{pushMessage}</p>
                      )}
                    </div>

                    <form
                      onSubmit={handleSubscribeAlerts}
                      className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3 space-y-2"
                    >
                      <p className="text-[11px] text-emerald-900 font-bold flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Recevoir les alertes par Email :</span>
                      </p>
                      <div className="flex gap-1.5">
                        <input
                          type="email"
                          required
                          placeholder="votre.email@gmail.com"
                          value={subscribeEmailInput}
                          onChange={(e) => setSubscribeEmailInput(e.target.value)}
                          className="w-full bg-white border border-emerald-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                        />
                        <button
                          type="submit"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs shrink-0 cursor-pointer transition shadow-xs"
                        >
                          Activer
                        </button>
                      </div>
                      {subscribeStatus && (
                        <p
                          className={`text-[10px] font-bold flex items-center gap-1 ${
                            subscribeStatus.ok ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {subscribeStatus.ok ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <AlertCircle className="w-3 h-3 text-red-500" />
                          )}
                          {subscribeStatus.text}
                        </p>
                      )}
                    </form>

                    <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                      {notifications.length === 0 ? (
                        <div className="py-6 text-center text-slate-500 font-medium space-y-1">
                          <p className="text-xs font-semibold text-slate-700">
                            Aucune nouvelle alerte pour le moment
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Les nouvelles offres et arrêtés officiels s'afficheront ici.
                          </p>
                        </div>
                      ) : (
                        notifications.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => {
                              setNotifOpen(false);
                              if (item.category === 'Concours' || item.category === 'Annonce Emploi') {
                                handleNavClick('annonces-concours');
                              } else if (item.category === 'Événement RH') {
                                handleNavClick('evenements');
                              }
                            }}
                            className="p-3 bg-slate-50 hover:bg-emerald-50/80 border border-slate-200/80 rounded-2xl transition cursor-pointer space-y-1 group"
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                  item.category === 'Concours'
                                    ? 'bg-teal-100 text-teal-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {item.category}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono">
                                {new Date(item.date).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            </div>
                            <p className="text-xs font-extrabold text-slate-900 group-hover:text-emerald-700 transition">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-slate-600 font-normal line-clamp-2">
                              {item.summary}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {currentUser ? (
              <div className="flex items-center gap-2">
                {currentUser.role === 'superadmin' && (
                  <button
                    onClick={() => handleNavClick('dashboard-superadmin')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      activeTab === 'dashboard-superadmin'
                        ? 'bg-emerald-600 text-white neon-emerald-btn'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Super Admin</span>
                  </button>
                )}
                {currentUser.role === 'entreprise' && (
                  <button
                    onClick={() => handleNavClick('dashboard-entreprise')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      activeTab === 'dashboard-entreprise'
                        ? 'bg-emerald-600 text-white neon-emerald-btn'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Mon Dashboard</span>
                  </button>
                )}

                <div className="relative">
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-2xl text-xs font-bold transition cursor-pointer"
                  >
                    {currentUser.avatarUrl ? (
                      <img
                        src={currentUser.avatarUrl}
                        alt={currentUser.name}
                        className="w-7 h-7 rounded-full object-cover border border-emerald-500"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-emerald-600 text-white text-[11px] font-black flex items-center justify-center border border-emerald-500">
                        {currentUser.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="text-left">
                      <span className="block text-slate-900 font-bold text-xs truncate max-w-[110px]">
                        {currentUser.name}
                      </span>
                      <span className="block text-[10px] text-emerald-700 font-bold uppercase">
                        {currentUser.role === 'superadmin'
                          ? 'Super Admin'
                          : currentUser.role === 'entreprise'
                          ? 'Entreprise'
                          : 'Candidat'}
                      </span>
                    </div>
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 text-xs font-semibold space-y-1">
                      <div className="px-3 py-2 border-b border-slate-100">
                        <p className="text-slate-500 text-[10px]">Connecté en tant que</p>
                        <p className="text-slate-900 truncate font-bold">{currentUser.email}</p>
                      </div>
                      {currentUser.role === 'superadmin' && (
                        <button
                          onClick={() => handleNavClick('dashboard-superadmin')}
                          className="w-full text-left px-3 py-2 text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100 rounded-xl transition flex items-center gap-2 cursor-pointer font-bold"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Console Super Admin</span>
                        </button>
                      )}
                      {currentUser.role === 'entreprise' && (
                        <button
                          onClick={() => handleNavClick('dashboard-entreprise')}
                          className="w-full text-left px-3 py-2 text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100 rounded-xl transition flex items-center gap-2 cursor-pointer font-bold"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Dashboard Entreprise</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleNavClick('admission')}
                        className="w-full text-left px-3 py-2 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-xl transition cursor-pointer"
                      >
                        Mon Espace CV
                      </button>
                      {onLogout && (
                        <button
                          onClick={() => {
                            onLogout();
                            setUserDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 rounded-xl transition flex items-center gap-2 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Se déconnecter
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs neon-emerald-btn hover:scale-[1.02] active:scale-95 transition flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Connexion / Inscription</span>
              </button>
            )}
          </div>

          {/* Mobile & Tablet menu trigger */}
          <div className="lg:hidden flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setUnreadCount(0);
                }}
                className="relative p-2 bg-slate-100 text-slate-700 border border-slate-200 rounded-xl transition cursor-pointer flex items-center justify-center min-h-[44px] min-w-[44px]"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5 text-slate-700" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[9px] font-black text-white shadow-xs tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="fixed left-3 right-3 top-16 sm:left-auto sm:right-0 sm:top-full sm:absolute mt-2 sm:w-80 max-w-sm bg-white/95 backdrop-blur-2xl border border-emerald-500/20 ring-1 ring-emerald-500/10 rounded-3xl shadow-2xl p-4 z-50 text-xs font-bold space-y-3"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <BellRing className="w-4 h-4 text-emerald-600" />
                        <span className="text-slate-900 font-black text-sm">Alertes Emploi</span>
                      </div>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="text-slate-400 hover:text-slate-700 p-1"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Mobile System-level Push Notification Toggle */}
                    <div className="bg-slate-50 border border-emerald-500/25 neon-emerald-ring rounded-2xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] text-slate-900 font-bold flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Alertes téléphone (même hors appli)</span>
                        </p>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            pushStatus === 'subscribed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : pushStatus === 'denied'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {pushStatus === 'subscribed'
                            ? 'Actif'
                            : pushStatus === 'denied'
                            ? 'Bloqué'
                            : 'Inactif'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleToggleSystemPush}
                          disabled={pushBusy || pushStatus === 'unsupported' || pushStatus === 'denied'}
                          className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                            pushStatus === 'subscribed'
                              ? 'bg-white border border-slate-200 text-slate-700'
                              : 'bg-emerald-600 text-white neon-emerald-btn'
                          }`}
                        >
                          {pushBusy
                            ? 'Traitement...'
                            : pushStatus === 'subscribed'
                            ? 'Désactiver'
                            : 'Activer notifications'}
                        </button>
                        {pushStatus === 'subscribed' && (
                          <button
                            type="button"
                            onClick={handleTestSystemPush}
                            disabled={pushBusy}
                            className="py-1.5 px-2.5 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200"
                          >
                            Tester
                          </button>
                        )}
                      </div>
                      {pushMessage && (
                        <p className="text-[10px] text-emerald-700 font-semibold">{pushMessage}</p>
                      )}
                    </div>

                    <form
                      onSubmit={handleSubscribeAlerts}
                      className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3 space-y-2"
                    >
                      <p className="text-[11px] text-emerald-900 font-bold flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Recevoir les alertes par Email :</span>
                      </p>
                      <div className="flex gap-1.5">
                        <input
                          type="email"
                          required
                          placeholder="votre.email@gmail.com"
                          value={subscribeEmailInput}
                          onChange={(e) => setSubscribeEmailInput(e.target.value)}
                          className="w-full bg-white border border-emerald-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                        />
                        <button
                          type="submit"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs shrink-0 cursor-pointer transition shadow-xs"
                        >
                          Activer
                        </button>
                      </div>
                      {subscribeStatus && (
                        <p
                          className={`text-[10px] font-bold flex items-center gap-1 ${
                            subscribeStatus.ok ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {subscribeStatus.ok ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <AlertCircle className="w-3 h-3 text-red-500" />
                          )}
                          {subscribeStatus.text}
                        </p>
                      )}
                    </form>

                    <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                      {notifications.length === 0 ? (
                        <div className="py-6 text-center text-slate-500 font-medium space-y-1">
                          <p className="text-xs font-semibold text-slate-700">
                            Aucune nouvelle alerte pour le moment
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Les nouvelles annonces s'afficheront ici.
                          </p>
                        </div>
                      ) : (
                        notifications.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => {
                              setNotifOpen(false);
                              if (item.category === 'Concours' || item.category === 'Annonce Emploi') {
                                handleNavClick('annonces-concours');
                              } else if (item.category === 'Événement RH') {
                                handleNavClick('evenements');
                              }
                            }}
                            className="p-3 bg-slate-50 hover:bg-emerald-50/80 border border-slate-200/80 rounded-2xl transition cursor-pointer space-y-1 group"
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                  item.category === 'Concours'
                                    ? 'bg-teal-100 text-teal-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {item.category}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono">
                                {new Date(item.date).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            </div>
                            <p className="text-xs font-extrabold text-slate-900 group-hover:text-emerald-700 transition">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-slate-600 font-normal line-clamp-2">
                              {item.summary}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {!currentUser ? (
              <button
                onClick={onOpenAuth}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-2 rounded-xl neon-emerald-btn active:scale-95 transition flex items-center gap-1 min-h-[44px]"
              >
                <User className="w-3.5 h-3.5" /> Connexion
              </button>
            ) : (
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-2 rounded-xl min-h-[44px] flex items-center cursor-pointer hover:bg-emerald-200 transition"
              >
                {currentUser.name.split(' ')[0]}
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/80 border border-slate-200/80 cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Menu principal"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden bg-white/95 backdrop-blur-[16px] border-b border-emerald-500/25 px-4 pt-3 pb-6 space-y-3 shadow-2xl max-h-[85vh] overflow-y-auto"
          >
            <div className="p-2 text-xs text-slate-600 font-bold border-b border-slate-100 flex items-center justify-between">
              <span>Navigation</span>
              {currentUser && onLogout && (
                <button
                  onClick={onLogout}
                  className="text-red-600 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" /> Déconnexion
                </button>
              )}
            </div>

            {currentUser?.role === 'superadmin' && (
              <button
                onClick={() => handleNavClick('dashboard-superadmin')}
                className="w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white neon-emerald-btn cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Console Super Administrateur</span>
                </div>
              </button>
            )}

            {currentUser?.role === 'entreprise' && (
              <button
                onClick={() => handleNavClick('dashboard-entreprise')}
                className="w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white neon-emerald-btn cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Tableau de bord Entreprise</span>
                </div>
              </button>
            )}

            {/* 1. Accueil */}
            <div className="space-y-1">
              <button
                onClick={() => handleNavClick('home')}
                className={`w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'home'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Briefcase className="w-4 h-4" />
                  <span>Accueil</span>
                </div>
              </button>
            </div>

            {/* 2. Accordion: Offres */}
            <div className="pt-2 border-t border-slate-100 space-y-1">
              <button
                onClick={() =>
                  setMobileAccordion(mobileAccordion === 'opportunites' ? null : 'opportunites')
                }
                className={`w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer ${
                  isGroupActive(['annonces-concours', 'admission', 'conseils'])
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-xs'
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-emerald-600" />
                  <span>Offres</span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                    mobileAccordion === 'opportunites' ? 'rotate-180 text-emerald-600' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {mobileAccordion === 'opportunites' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden pl-3 space-y-1.5 border-l-2 border-emerald-500/30 my-1.5"
                  >
                    <button
                      onClick={() => handleNavClick('annonces-concours')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'annonces-concours'
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'text-slate-700 hover:bg-slate-100 bg-white/60'
                      }`}
                    >
                      <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="font-extrabold text-xs">Annonces d'Emploi</div>
                        <div className="text-[10px] opacity-80 font-normal">Offres vérifiées PME</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('annonces-concours')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'annonces-concours'
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'text-slate-700 hover:bg-slate-100 bg-white/60'
                      }`}
                    >
                      <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="font-extrabold text-xs">Concours Administratifs</div>
                        <div className="text-[10px] opacity-80 font-normal">Arrêtés MINFOPRA / ENAM</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('admission')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'admission'
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'text-slate-700 hover:bg-slate-100 bg-white/60'
                      }`}
                    >
                      <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="font-extrabold text-xs">Déposer mon CV (Admission)</div>
                        <div className="text-[10px] opacity-80 font-normal">CVthèque directe</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('conseils')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'conseils'
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'text-slate-700 hover:bg-slate-100 bg-white/60'
                      }`}
                    >
                      <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />
                      <div>
                        <div className="font-extrabold text-xs">Conseils Carrière</div>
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
                className={`w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                  isGroupActive(['demandes-entreprises', 'visibilite', 'services', 'evenements'])
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <span>Espace PME & RH</span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                    mobileAccordion === 'pme' ? 'rotate-180 text-emerald-600' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {mobileAccordion === 'pme' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="overflow-hidden pl-2.5 space-y-1 border-l-2 border-emerald-500/30 my-1"
                  >
                    <button
                      onClick={() => handleNavClick('demandes-entreprises')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'demandes-entreprises'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div>Chercher du personnel</div>
                        <div className="text-[10px] opacity-80 font-normal">Besoins RH en 2 min</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('visibilite')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'visibilite'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div>Mini-sites Vitrines PME</div>
                        <div className="text-[10px] opacity-80 font-normal">Présence web locale</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('services')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'services'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div>Nos Services RH</div>
                        <div className="text-[10px] opacity-80 font-normal">Rédaction & coaching</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('evenements')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'evenements'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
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
                className={`w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                  isGroupActive(['a-propos', 'contact'])
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-slate-500" />
                  <span>Info & Contact</span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                    mobileAccordion === 'info' ? 'rotate-180 text-emerald-600' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {mobileAccordion === 'info' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="overflow-hidden pl-2.5 space-y-1 border-l-2 border-emerald-500/30 my-1"
                  >
                    <button
                      onClick={() => handleNavClick('a-propos')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'a-propos'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Info className="w-4 h-4 text-slate-500 shrink-0" />
                      <div>
                        <div>À propos de nous</div>
                        <div className="text-[10px] opacity-80 font-normal">Mission & FAQ</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavClick('contact')}
                      className={`w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                        activeTab === 'contact'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <PhoneCall className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div>Contact & Support</div>
                        <div className="text-[10px] opacity-80 font-normal">Yaoundé, Douala & WhatsApp</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
