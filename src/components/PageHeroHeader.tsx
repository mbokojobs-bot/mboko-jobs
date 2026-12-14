import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronDown, User, CheckCircle2 } from 'lucide-react';
import { ThreeDHeroBackground } from './ThreeDHeroBackground';
import { useAuth } from '../context/AuthContext';

interface PageHeroHeaderProps {
  badge?: string;
  title: string;
  highlightText?: string;
  description: string;
  image: string;
  primaryActionText?: string;
  onPrimaryAction?: () => void;
}

export const PageHeroHeader: React.FC<PageHeroHeaderProps> = ({
  badge,
  title,
  highlightText,
  description,
  image,
  primaryActionText,
  onPrimaryAction,
}) => {
  const { currentUser } = useAuth();

  const handleScrollDown = () => {
    window.scrollBy({ top: window.innerHeight * 0.65, behavior: 'smooth' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full min-h-[70vh] sm:min-h-[78vh] lg:min-h-[82vh] rounded-3xl lg:rounded-[36px] overflow-hidden shadow-2xl border border-slate-800/90 mb-10 bg-slate-950 group flex flex-col justify-between"
    >
      {/* 3D Interactive Three.js Particles Mesh Canvas */}
      <ThreeDHeroBackground theme="dark" />

      {/* Background Cover Image with High Contrast Overlay */}
      <div className="absolute inset-0 z-0">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transform group-hover:scale-105 transition-transform duration-1000 ease-out"
          style={{ backgroundImage: `url('${image}')` }}
        />
        {/* Multilayered Professional Gradients */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-slate-950/50 z-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40 z-10" />
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-orange-500/15 rounded-full blur-3xl z-10 pointer-events-none" />
      </div>

      {/* Top Header Row (User Status or Section Badge) */}
      <div className="relative z-20 px-6 sm:px-10 pt-8 flex items-center justify-between flex-wrap gap-3">
        {badge ? (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/70 backdrop-blur-xl border border-emerald-500/40 text-emerald-300 text-xs font-black shadow-md">
            <span>{badge}</span>
          </div>
        ) : <div />}

        {currentUser && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 backdrop-blur-xl border border-emerald-400/40 text-emerald-300 text-xs font-black shadow-md"
          >
            <User className="w-3.5 h-3.5 text-emerald-400" />
            <span>Connecté : {currentUser.name} ({currentUser.role === 'candidat' ? 'Candidat' : 'Entreprise'})</span>
          </motion.div>
        )}
      </div>

      {/* Hero Content Section */}
      <div className="relative z-20 px-6 sm:px-12 lg:px-16 py-10 sm:py-16 max-w-4xl my-auto space-y-6">
        {currentUser && (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold backdrop-blur-md">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Compte Vérifié • {currentUser.city || 'Cameroun'}</span>
          </div>
        )}

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.12] font-sans">
          {title}{' '}
          {highlightText && (
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-emerald-400">
              {highlightText}
            </span>
          )}
        </h1>

        <p className="text-sm sm:text-base lg:text-lg text-slate-200 font-medium leading-relaxed max-w-3xl">
          {description}
        </p>

        {primaryActionText && onPrimaryAction && (
          <div className="pt-2">
            <button
              onClick={onPrimaryAction}
              className="px-7 py-4 rounded-2xl bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold text-sm shadow-2xl shadow-orange-500/35 transition transform hover:-translate-y-1 active:translate-y-0 flex items-center gap-2.5 cursor-pointer min-h-[48px]"
            >
              <span>{primaryActionText}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Scroll Indicator */}
      <div className="relative z-20 px-6 sm:px-12 pb-6 flex items-center justify-between">
        <button
          onClick={handleScrollDown}
          className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-orange-400 transition cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-700/80 flex items-center justify-center group-hover:border-orange-500 transition">
            <ChevronDown className="w-4 h-4 text-slate-300 group-hover:text-orange-400 animate-bounce" />
          </div>
          <span className="tracking-wider uppercase text-[10px]">Découvrir le contenu</span>
        </button>

        <div className="text-[11px] font-bold text-slate-400 hidden sm:block">
          Portail Vérifié • Cameroun
        </div>
      </div>
    </motion.div>
  );
};
