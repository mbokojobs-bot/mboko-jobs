import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { FloatingContactWidget } from './components/FloatingContactWidget';
import { AuthModal, UserProfile } from './components/AuthModal';
import { SplashScreen } from './components/SplashScreen';
import { useSEO } from './hooks/useSEO';
import { useAuth } from './context/AuthContext';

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

  // Central Auth Context Hook
  const { currentUser, login, logout, isAuthOpen, openAuth, closeAuth } = useAuth();

  // Dynamic SEO meta tags management
  useSEO(activeTab);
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
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-600 selection:text-white relative overflow-x-hidden">
      
      {/* 10-Second Executive Circular Splash Screen */}
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} durationSeconds={10} />}

      {/* Modern Responsive Container Shell */}
      <div className="w-full max-w-[1600px] mx-auto bg-white min-h-screen shadow-sm lg:border-x lg:border-slate-200/80 flex flex-col relative">

        {/* Header Navbar */}
        <Header 
          activeTab={activeTab === 'mini-site-detail' ? 'visibilite' : activeTab === 'article-detail' ? 'conseils' : activeTab} 
          setActiveTab={setActiveTab} 
          currentUser={currentUser}
          onOpenAuth={openAuth}
          onLogout={logout}
        />

        {/* Main Content Area */}
        <main className="flex-1 w-full relative z-10 pb-24 md:pb-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ 
                opacity: 1, 
                y: 0,
                transition: {
                  duration: 0.25,
                  ease: 'easeOut'
                }
              }}
              exit={{ 
                opacity: 0, 
                y: -6,
                transition: { duration: 0.15 }
              }}
            >
              {renderActivePage()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Direct WhatsApp Support Button */}
        <FloatingContactWidget onOpenAuth={openAuth} />

        {/* Auth Modal */}
        <AuthModal
          isOpen={isAuthOpen}
          onClose={closeAuth}
          onLoginSuccess={login}
        />

        {/* Footer */}
        <Footer 
          setActiveTab={setActiveTab} 
        />

        {/* Mobile Bottom Navigation */}
        <MobileBottomNav 
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          currentUser={currentUser}
          onOpenAuth={openAuth}
        />

      </div>

    </div>
  );
}
