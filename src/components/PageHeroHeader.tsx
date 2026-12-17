import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronDown, User, CheckCircle2 } from 'lucide-react';
import { ThreeDHeroBackground } from './ThreeDHeroBackground';
import { useAuth } from '../context/AuthContext';
import { APP_IMAGES, handleImageFallback, resolveOptimizedImage } from '../lib/images';

interface PageHeroHeaderProps {
  badge?: string;
  title: string;
  highlightText?: string;
  description: string;
  image?: string;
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
  const resolvedImage = resolveOptimizedImage(image, APP_IMAGES.heroOfficeTeam);

  const handleScrollDown = () => {
    window.scrollBy({ top: window.innerHeight * 0.62, behavior: 'smooth' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full min-h-[64vh] sm:min-h-[70vh] lg:min-h-[74vh] rounded-3xl lg:rounded-[36px] overflow-hidden shadow-2xl border border-slate-800/90 mb-10 bg-slate-950 group flex flex-col justify-between"
    >
      {/* 3D Interactive Three.js Particles Mesh Canvas */}
      <ThreeDHeroBackground theme="dark" />

      {/* Native Eager High-Priority Hero Cover Image */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src={resolvedImage}
          alt={title}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          onError={(e) => handleImageFallback(e, APP_IMAGES.heroOfficeTeam)}
          className="absolute inset-0 w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-1000 ease-out"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/82 to-emerald-950/40 z-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40 z-10" />
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-emerald-500/15 rounded-full blur-3xl z-10 pointer-events-none" />
      </div>

      {/* Top Header Row */}
      <div className="relative z-20 px-6 sm:px-10 pt-8 flex items-center justify-between flex-wrap gap-3">
        {badge ? (
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-300 font-mono">
            {badge}
          </p>
        ) : (
          <div />
        )}

        {currentUser && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 backdrop-blur-xl border border-emerald-400/40 text-emerald-200 text-xs font-bold shadow-md"
          >
            <User className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {currentUser.name} (
              {currentUser.role === 'superadmin'
                ? 'Super Admin'
                : currentUser.role === 'entreprise'
                ? 'Entreprise'
                : 'Candidat'}
              )
            </span>
          </motion.div>
        )}
      </div>

      {/* Hero Content Section */}
      <div className="relative z-20 px-6 sm:px-12 lg:px-16 py-10 sm:py-14 max-w-4xl my-auto space-y-6">
        {currentUser && (
          <div className="inline-flex items-center gap-2 text-emerald-300 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Compte Vérifié · {currentUser.city || 'Cameroun'}</span>
          </div>
        )}

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.12] font-sans">
          {title}{' '}
          {highlightText && (
            <span className="text-emerald-400 neon-emerald-text">
              {highlightText}
            </span>
          )}
        </h1>

        <p className="text-sm sm:text-base lg:text-lg text-slate-200 font-normal leading-relaxed max-w-3xl">
          {description}
        </p>

        {primaryActionText && onPrimaryAction && (
          <div className="pt-2">
            <motion.button
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              onClick={onPrimaryAction}
              className="px-7 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm neon-emerald-btn transition flex items-center gap-2.5 cursor-pointer min-h-[48px]"
            >
              <span>{primaryActionText}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </div>
        )}
      </div>

      {/* Bottom Scroll Indicator */}
      <div className="relative z-20 px-6 sm:px-12 pb-6 flex items-center justify-between">
        <button
          onClick={handleScrollDown}
          className="flex items-center gap-2.5 text-xs font-bold text-slate-300 hover:text-emerald-300 transition cursor-pointer group"
        >
          <motion.div
            animate={{ y: [0, 4, 0] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
            className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-700/80 flex items-center justify-center group-hover:border-emerald-500 transition"
          >
            <ChevronDown className="w-4 h-4 text-slate-300 group-hover:text-emerald-300" />
          </motion.div>
          <span className="tracking-wider uppercase text-[10px]">Découvrir le contenu</span>
        </button>

        <div className="text-[11px] font-bold text-slate-400 hidden sm:block">
          Portail Vérifié · Cameroun
        </div>
      </div>
    </motion.div>
  );
};
