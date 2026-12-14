import React from 'react';
import { 
  Home,
  Briefcase, 
  FileCheck, 
  Building2, 
  User, 
  LogIn 
} from 'lucide-react';
import { motion } from 'motion/react';
import { UserProfile } from './AuthModal';

interface MobileBottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onOpenAuth
}) => {
  const isOpportunitiesActive = ['annonces-concours', 'conseils'].includes(activeTab);
  const isPmeActive = ['demandes-entreprises', 'visibilite', 'services', 'evenements'].includes(activeTab);

  const handleAccountClick = () => {
    if (currentUser) {
      setActiveTab('admission');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (onOpenAuth) {
      onOpenAuth();
    }
  };

  return (
    <nav 
      id="mobile-bottom-app-dock"
      aria-label="Navigation principale mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-2xl border-t border-slate-200/90 shadow-[0_-8px_25px_rgba(0,0,0,0.06)] px-2 py-1 pb-safe"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        
        {/* 1. Accueil */}
        <button
          onClick={() => {
            setActiveTab('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-h-[48px] min-w-[56px] relative ${
            activeTab === 'home' 
              ? 'text-emerald-700 font-black' 
              : 'text-slate-500 hover:text-slate-900 font-medium'
          }`}
        >
          <Home className={`w-5 h-5 transition-transform ${activeTab === 'home' ? 'scale-110 text-emerald-700' : ''}`} />
          <span className="text-[10px] mt-1 tracking-tight">Accueil</span>
          {activeTab === 'home' && (
            <motion.span 
              layoutId="mobile-dock-active-indicator"
              className="absolute -top-1 w-5 h-1 bg-emerald-600 rounded-full"
            />
          )}
        </button>

        {/* 2. Offres */}
        <button
          onClick={() => {
            setActiveTab('annonces-concours');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-h-[48px] min-w-[56px] relative ${
            isOpportunitiesActive 
              ? 'text-emerald-700 font-black' 
              : 'text-slate-500 hover:text-slate-900 font-medium'
          }`}
        >
          <div className="relative">
            <Briefcase className={`w-5 h-5 transition-transform ${isOpportunitiesActive ? 'scale-110 text-emerald-600' : ''}`} />
            <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <span className="text-[10px] mt-1 tracking-tight">Offres</span>
          {isOpportunitiesActive && (
            <motion.span 
              layoutId="mobile-dock-active-indicator"
              className="absolute -top-1 w-5 h-1 bg-emerald-600 rounded-full"
            />
          )}
        </button>

        {/* 3. Center Elevated Action: Déposer CV (Admission) */}
        <div className="relative -top-3">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              setActiveTab('admission');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-orange-500 text-white shadow-lg shadow-emerald-600/30 p-2 cursor-pointer border-2 border-white ring-2 ring-emerald-500/20"
            aria-label="Déposer mon CV"
          >
            <FileCheck className="w-6 h-6 text-white" />
          </motion.button>
          <span className="block text-center text-[9px] font-black text-slate-800 tracking-tight mt-0.5">
            Déposer CV
          </span>
        </div>

        {/* 4. Espace PME */}
        <button
          onClick={() => {
            setActiveTab('demandes-entreprises');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-h-[48px] min-w-[56px] relative ${
            isPmeActive 
              ? 'text-slate-950 font-black' 
              : 'text-slate-500 hover:text-slate-900 font-medium'
          }`}
        >
          <Building2 className={`w-5 h-5 transition-transform ${isPmeActive ? 'scale-110 text-slate-900' : ''}`} />
          <span className="text-[10px] mt-1 tracking-tight">PME & RH</span>
          {isPmeActive && (
            <motion.span 
              layoutId="mobile-dock-active-indicator"
              className="absolute -top-1 w-5 h-1 bg-slate-900 rounded-full"
            />
          )}
        </button>

        {/* 5. Mon Compte / Connexion */}
        <button
          onClick={handleAccountClick}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-h-[48px] min-w-[56px] text-slate-500 hover:text-slate-900 font-medium relative"
        >
          {currentUser ? (
            <div className="relative">
              <img 
                src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'} 
                alt={currentUser.name} 
                className="w-5 h-5 rounded-full object-cover border border-emerald-500"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-white" />
            </div>
          ) : (
            <LogIn className="w-5 h-5" />
          )}
          <span className="text-[10px] mt-1 tracking-tight truncate max-w-[56px]">
            {currentUser ? currentUser.name.split(' ')[0] : 'Connexion'}
          </span>
        </button>

      </div>
    </nav>
  );
};
