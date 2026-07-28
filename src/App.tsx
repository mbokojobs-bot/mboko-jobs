import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { FloatingContactWidget } from './components/FloatingContactWidget';
import { AuthModal, UserProfile } from './components/AuthModal';
import { SplashScreen } from './components/SplashScreen';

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
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTabState] = useState<string>('home');
  const [selectedMiniSiteSlug, setSelectedMiniSiteSlug] = useState<string | null>(null);
  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(null);
  const [homeSearchKeywords, setHomeSearchKeywords] = useState<string>('');
  const [homeSearchLocation, setHomeSearchLocation] = useState<string>('');

  // Synchronized setter that updates the browser URL hash for shareability
  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    if (TAB_TO_HASH[tab] && window.location.hash !== TAB_TO_HASH[tab]) {
      window.location.hash = TAB_TO_HASH[tab];
    }
  };

  // Auth State
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('mboko_jobs_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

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

  const handleSearchFromHome = (keywords: string, location: string) => {
    setHomeSearchKeywords(keywords);
    setHomeSearchLocation(location);
    setActiveTab('annonces-concours');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('mboko_jobs_user');
    setCurrentUser(null);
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

      default:
        return <Home setActiveTab={setActiveTab} onSelectMiniSite={handleSelectMiniSite} />;
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans selection:bg-orange-500 selection:text-white relative overflow-x-hidden">
      
      {/* High-End Launch Splash Screen */}
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Background Soft Ambient Glows */}
      <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-orange-500/5 blur-[140px] rounded-full pointer-events-none z-0"></div>
      <div className="fixed bottom-10 right-10 w-[600px] h-[600px] bg-emerald-500/5 blur-[160px] rounded-full pointer-events-none z-0"></div>

      {/* Top Header Navbar */}
      <Header 
        activeTab={activeTab === 'mini-site-detail' ? 'visibilite' : activeTab === 'article-detail' ? 'conseils' : activeTab} 
        setActiveTab={setActiveTab} 
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      {/* Main Content Area - Full Width Banners with Constrained Page Sub-sections */}
      <main className="flex-1 w-full relative z-10 pb-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 16 }}
            animate={{ 
              opacity: 1, 
              y: 0,
              transition: {
                duration: 0.35,
                ease: [0.22, 1, 0.36, 1]
              }
            }}
            exit={{ 
              opacity: 0, 
              y: -12,
              transition: { duration: 0.2 }
            }}
          >
            {renderActivePage()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating Call & Authentic WhatsApp Support Button */}
      <FloatingContactWidget onOpenAuth={() => setIsAuthOpen(true)} />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* Footer */}
      <Footer 
        setActiveTab={setActiveTab} 
      />

    </div>
  );
}
