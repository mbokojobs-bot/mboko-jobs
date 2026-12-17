import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, MotionConfig, useScroll, useSpring } from 'motion/react';
import { BellRing, X } from 'lucide-react';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { FloatingContactWidget } from './components/FloatingContactWidget';
import { AuthModal, UserProfile } from './components/AuthModal';
import { SplashScreen } from './components/SplashScreen';
import { PWAStatusControls } from './components/PWAStatusControls';
import { useSEO } from './hooks/useSEO';
import { useAuth } from './context/AuthContext';
import {
  isPushSupported,
  getCurrentPushStatus,
  subscribeToSystemPush,
  showInstantLocalNotification,
} from './lib/pushNotifications';

import { Home } from './pages/Home';
import { AnnoncesConcours } from './pages/AnnoncesConcours';
import { Admission } from './pages/Admission';
import { DemandesEntreprises } from './pages/DemandesEntreprises';
import { Visibilite } from './pages/Visibilite';
import { MiniSiteDetail } from './pages/MiniSiteDetail';
import { Events } from './pages/Events';
import { Services } from './pages/Services';
import { Conseils } from './pages/Conseils';
import { ConseilsDetail } from './pages/ConseilsDetail';
import { About } from './pages/About';
import { Contact } from './pages/Contact';
import { SuperAdminDashboard } from './pages/SuperAdminDashboard';
import { EnterpriseDashboard } from './pages/EnterpriseDashboard';

const TAB_TO_HASH: Record<string, string> = {
  'home': '#/accueil',
  'annonces-concours': '#/annonces-concours',
  'admission': '#/admission',
  'demandes-entreprises': '#/demandes-entreprises',
  'visibilite': '#/visibilite',
  'evenements': '#/evenements',
  'services': '#/services',
  'conseils': '#/conseils',
  'a-propos': '#/a-propos',
  'contact': '#/contact',
  'dashboard-superadmin': '#/dashboard-superadmin',
  'dashboard-entreprise': '#/dashboard-entreprise',
};

const HASH_TO_TAB: Record<string, string> = {
  '': 'home',
  '#': 'home',
  '#/': 'home',
  '#/accueil': 'home',
  '#/annonces-concours': 'annonces-concours',
  '#/opportunites': 'annonces-concours',
  '#/admission': 'admission',
  '#/depot-cv': 'admission',
  '#/demandes-entreprises': 'demandes-entreprises',
  '#/visibilite': 'visibilite',
  '#/evenements': 'evenements',
  '#/services': 'services',
  '#/conseils': 'conseils',
  '#/a-propos': 'a-propos',
  '#/contact': 'contact',
  '#/dashboard-superadmin': 'dashboard-superadmin',
  '#/superadmin': 'dashboard-superadmin',
  '#/dashboard-entreprise': 'dashboard-entreprise',
  '#/entreprise': 'dashboard-entreprise',
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTabState] = useState<string>('home');

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  // Central Auth Context Hook
  const { currentUser, login, logout, isAuthOpen, openAuth, closeAuth, getIdToken } = useAuth();

  // Dynamic SEO meta tags management
  useSEO(activeTab);
  const [selectedMiniSiteSlug, setSelectedMiniSiteSlug] = useState<string | null>(null);
  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(null);
  const [homeSearchKeywords, setHomeSearchKeywords] = useState<string>('');
  const [homeSearchLocation, setHomeSearchLocation] = useState<string>('');
  const [homeSearchContractType, setHomeSearchContractType] = useState<string>('Tous');
  const [homeSearchSector, setHomeSearchSector] = useState<string>('');

  // WhatsApp-style System Push Notification Prompt state
  const [showPushPrompt, setShowPushPrompt] = useState(false);
  const [pushActivating, setPushActivating] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const checkPush = async () => {
      if (!currentUser || !isPushSupported()) {
        if (active) setShowPushPrompt(false);
        return;
      }
      const dismissed = sessionStorage.getItem('mboko_push_prompt_dismissed');
      if (dismissed) return;
      const status = await getCurrentPushStatus();
      if (active) {
        setShowPushPrompt(status === 'default' || status === 'granted');
      }
    };
    checkPush();
    return () => {
      active = false;
    };
  }, [currentUser]);

  // Real-time Supabase notifications sync so active browser/PWA users get instant OS alerts
  useEffect(() => {
    let initialized = false;
    const seenIds = new Set<string>();
    const savedLastId = localStorage.getItem('mboko_last_seen_notif_id');
    if (savedLastId) seenIds.add(savedLastId);

    const pollNotifications = async () => {
      try {
        const res = await fetch('/api/notifications');
        if (!res.ok) return;
        const data = await res.json();
        const items: Array<{ id: string; title: string; category?: string; summary?: string }> =
          Array.isArray(data?.notifications) ? data.notifications : [];
        if (items.length === 0) return;

        if (!initialized) {
          items.forEach((n) => seenIds.add(String(n.id)));
          localStorage.setItem('mboko_last_seen_notif_id', String(items[0].id));
          initialized = true;
          return;
        }

        const latest = items[0];
        if (latest && !seenIds.has(String(latest.id))) {
          seenIds.add(String(latest.id));
          localStorage.setItem('mboko_last_seen_notif_id', String(latest.id));
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            showInstantLocalNotification(
              `${latest.category || 'Alerte Mboko Jobs'} — ${latest.title}`,
              latest.summary || 'Nouvelle annonce disponible sur Mboko Jobs.',
              '/#/annonces-concours'
            );
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    pollNotifications();
    const interval = window.setInterval(pollNotifications, 30000);
    window.addEventListener('focus', pollNotifications);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', pollNotifications);
    };
  }, []);

  const handleEnableSystemPush = async () => {
    setPushActivating(true);
    const idToken = await getIdToken();
    const res = await subscribeToSystemPush({
      idToken,
      role: currentUser?.role || 'candidat',
      userUid: currentUser?.id || null,
      userEmail: currentUser?.email || null,
    });
    setPushActivating(false);
    setPushFeedback(res.message);
    if (res.ok) {
      setTimeout(() => {
        setShowPushPrompt(false);
        setPushFeedback(null);
      }, 1800);
    }
  };

  // Synchronized setter that updates the browser URL hash for shareability
  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    if (TAB_TO_HASH[tab] && window.location.hash !== TAB_TO_HASH[tab]) {
      window.location.hash = TAB_TO_HASH[tab];
    }
  };

  const handleAuthLoginSuccess = (user: UserProfile) => {
    login(user);
    if (user.role === 'superadmin') {
      setActiveTab('dashboard-superadmin');
    } else if (user.role === 'entreprise') {
      setActiveTab('dashboard-entreprise');
    }
  };

  // URL Hash Listener for deep linking & browser history support
  useEffect(() => {
    const syncFromHash = () => {
      const rawHash = window.location.hash;
      if (!rawHash || rawHash === '#' || rawHash === '#/') {
        window.location.hash = '#/accueil';
        setActiveTabState('home');
        return;
      }

      if (rawHash.startsWith('#/mini-site/')) {
        const slug = rawHash.replace('#/mini-site/', '');
        if (slug) {
          setSelectedMiniSiteSlug(slug);
          setActiveTabState('mini-site-detail');
          return;
        }
      }

      if (rawHash.startsWith('#/conseils/') && rawHash !== '#/conseils') {
        const slug = rawHash.replace('#/conseils/', '');
        if (slug) {
          setSelectedArticleSlug(slug);
          setActiveTabState('article-detail');
          return;
        }
      }

      if (HASH_TO_TAB[rawHash]) {
        setActiveTabState(HASH_TO_TAB[rawHash]);
      } else {
        setActiveTabState('home');
        window.location.hash = '#/accueil';
      }
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const handleSelectMiniSite = (slug: string) => {
    setSelectedMiniSiteSlug(slug);
    setActiveTabState('mini-site-detail');
    window.location.hash = `#/mini-site/${slug}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectArticle = (slug: string) => {
    setSelectedArticleSlug(slug);
    setActiveTabState('article-detail');
    window.location.hash = `#/conseils/${slug}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchFromHome = (
    keywords: string,
    location: string,
    contractType = 'Tous',
    sector = ''
  ) => {
    setHomeSearchKeywords(keywords);
    setHomeSearchLocation(location);
    setHomeSearchContractType(contractType || 'Tous');
    setHomeSearchSector(sector);
    setActiveTab('annonces-concours');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderActivePage = () => {
    switch (activeTab) {
      case 'home':
        return (
          <Home
            setActiveTab={setActiveTab}
            onSelectMiniSite={handleSelectMiniSite}
            onSearchFromHome={handleSearchFromHome}
          />
        );

      case 'annonces-concours':
        return (
          <AnnoncesConcours
            setActiveTab={setActiveTab}
            initialSearchQuery={homeSearchKeywords}
            initialLocationQuery={homeSearchLocation}
            initialContractType={homeSearchContractType}
            initialSector={homeSearchSector}
          />
        );

      case 'admission':
        return <Admission />;

      case 'demandes-entreprises':
        return <DemandesEntreprises />;

      case 'visibilite':
        return <Visibilite onSelectMiniSite={handleSelectMiniSite} />;

      case 'mini-site-detail':
        return selectedMiniSiteSlug ? (
          <MiniSiteDetail
            slug={selectedMiniSiteSlug}
            onBack={() => setActiveTab('visibilite')}
            setActiveTab={setActiveTab}
          />
        ) : (
          <Visibilite onSelectMiniSite={handleSelectMiniSite} />
        );

      case 'evenements':
        return <Events />;

      case 'services':
        return <Services />;

      case 'conseils':
        return <Conseils onSelectArticle={handleSelectArticle} setActiveTab={setActiveTab} />;

      case 'article-detail':
        return selectedArticleSlug ? (
          <ConseilsDetail
            slug={selectedArticleSlug}
            onBack={() => setActiveTab('conseils')}
            setActiveTab={setActiveTab}
          />
        ) : (
          <Conseils onSelectArticle={handleSelectArticle} setActiveTab={setActiveTab} />
        );

      case 'a-propos':
        return <About setActiveTab={setActiveTab} />;

      case 'contact':
        return <Contact />;

      case 'dashboard-superadmin':
        return <SuperAdminDashboard setActiveTab={setActiveTab} onOpenAuth={openAuth} />;

      case 'dashboard-entreprise':
        return <EnterpriseDashboard setActiveTab={setActiveTab} onOpenAuth={openAuth} />;

      default:
        return <Home setActiveTab={setActiveTab} onSelectMiniSite={handleSelectMiniSite} />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-600 selection:text-white relative overflow-x-hidden">
        {/* Subtle Luminous Scroll Progress Indicator */}
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-[3px] neon-emerald-line origin-left z-[60] pointer-events-none"
        />

        {/* Executive Circular Splash Screen */}
        {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} durationSeconds={2.4} />}

        {/* Modern Responsive Container Shell */}
        <div className="w-full max-w-[1600px] mx-auto bg-white min-h-screen shadow-sm lg:border-x lg:border-slate-200/80 flex flex-col relative">
          {/* PWA Offline Banner & Install Prompt */}
          <PWAStatusControls />

          {/* Header Navbar */}
          <Header
            activeTab={
              activeTab === 'mini-site-detail'
                ? 'visibilite'
                : activeTab === 'article-detail'
                ? 'conseils'
                : activeTab
            }
            setActiveTab={setActiveTab}
            currentUser={currentUser}
            onOpenAuth={openAuth}
            onLogout={logout}
          />

          {/* Non-blocking System Push Notification Bar for Authenticated Users */}
          <AnimatePresence>
            {currentUser && showPushPrompt && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-emerald-50/90 border-b border-emerald-200/80 px-4 py-2.5 z-30"
              >
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 text-slate-800 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <BellRing className="w-3.5 h-3.5" />
                    </span>
                    <p className="font-semibold text-[11px] sm:text-xs">
                      {pushFeedback ||
                        "Activez les alertes directes sur votre téléphone ou ordinateur pour recevoir les offres même hors de l'application."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={handleEnableSystemPush}
                      disabled={pushActivating}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-[11px] neon-emerald-btn transition cursor-pointer disabled:opacity-60"
                    >
                      {pushActivating ? 'Activation...' : 'Activer les alertes'}
                    </button>
                    <button
                      onClick={() => {
                        sessionStorage.setItem('mboko_push_prompt_dismissed', '1');
                        setShowPushPrompt(false);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Fermer la bannière d'alertes"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Content Area */}
          <main className="flex-1 w-full relative z-10 pb-24 md:pb-16">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: 0.32,
                    ease: [0.16, 1, 0.3, 1],
                  },
                }}
                exit={{
                  opacity: 0,
                  y: -8,
                  transition: { duration: 0.16, ease: 'easeIn' },
                }}
              >
                {renderActivePage()}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Direct WhatsApp Support Button */}
          <FloatingContactWidget onOpenAuth={openAuth} />

          {/* Auth Modal */}
          <AuthModal isOpen={isAuthOpen} onClose={closeAuth} onLoginSuccess={handleAuthLoginSuccess} />

          {/* Footer */}
          <Footer setActiveTab={setActiveTab} />

          {/* Mobile Bottom Navigation */}
          <MobileBottomNav
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            currentUser={currentUser}
            onOpenAuth={openAuth}
          />
        </div>
      </div>
    </MotionConfig>
  );
}
