import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  FileCheck,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';
import { ThreeDHeroBackground } from './ThreeDHeroBackground';
import { APP_IMAGES, handleImageFallback, preloadCriticalImages } from '../lib/images';

export interface SlideData {
  id: string;
  eyebrow: string;
  title: string;
  highlightText: string;
  subtitle: string;
  image: string;
  alt: string;
  primaryActionText: string;
  primaryActionTab: string;
  secondaryActionText: string;
  secondaryActionTab: string;
  statsTag: string;
}

const slides: SlideData[] = [
  {
    id: 'slide-1',
    eyebrow: 'Portail National Emploi & Recrutement · Cameroun',
    title: 'Connectez vos compétences aux',
    highlightText: 'meilleures PME locales',
    subtitle:
      'Mboko Jobs simplifie le recrutement de proximité à Yaoundé, Douala, Bafoussam et Garoua. Déposez votre CV vérifié en 2 minutes.',
    image: APP_IMAGES.heroProfessionals,
    alt: 'Professionnels camerounais en recrutement',
    primaryActionText: 'Déposer mon CV (Gratuit)',
    primaryActionTab: 'admission',
    secondaryActionText: 'Offres & Concours',
    secondaryActionTab: 'annonces-concours',
    statsTag: '1 250+ CVs transmis ce mois',
  },
  {
    id: 'slide-2',
    eyebrow: 'Arrêtés Officiels MINFOPRA & Concours Publics',
    title: 'Postulez aux concours administratifs et',
    highlightText: "recrutements officiels de l'État",
    subtitle:
      'Accédez en direct aux arrêtés officiels des concours administratifs, ENAM, Police, Santé et Enseignement avec dossiers de candidature guidés.',
    image: APP_IMAGES.heroOfficeTeam,
    alt: 'Équipe professionnelle en bureau au Cameroun',
    primaryActionText: 'Consulter les Concours',
    primaryActionTab: 'annonces-concours',
    secondaryActionText: 'Conseils Carrière',
    secondaryActionTab: 'conseils',
    statsTag: '100% Arrêtés Officiels Vérifiés',
  },
  {
    id: 'slide-3',
    eyebrow: 'Services Recruteurs & PME Camerounaises',
    title: 'Gagnez du temps et trouvez vos',
    highlightText: 'futurs talents RH qualifiés',
    subtitle:
      'Exprimez vos besoins en personnel sous-traité, permanents ou stagiaires. Notre équipe RH présélectionne les candidats sur mesure.',
    image: APP_IMAGES.heroDoualaMeeting,
    alt: 'Réunion de recrutement PME à Douala',
    primaryActionText: 'Chercher du Personnel',
    primaryActionTab: 'demandes-entreprises',
    secondaryActionText: 'Créer un Mini-site Vitrine',
    secondaryActionTab: 'visibilite',
    statsTag: '180+ PME Partenaires Actives',
  },
];

interface HeroSliderProps {
  setActiveTab: (tab: string) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ setActiveTab }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    preloadCriticalImages();
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 7500);
    return () => clearInterval(timer);
  }, []);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const scrollToNextSection = () => {
    const nextSection = document.getElementById('search-job-section');
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollBy({ top: window.innerHeight * 0.78, behavior: 'smooth' });
    }
  };

  const currentSlide = slides[currentIndex];

  return (
    <section className="relative w-full min-h-[82vh] lg:min-h-[88vh] rounded-3xl lg:rounded-[36px] overflow-hidden shadow-2xl border border-slate-800/90 mb-10 bg-slate-950 group flex flex-col justify-between">
      {/* 3D Interactive Three.js Particles Mesh Canvas */}
      <ThreeDHeroBackground theme="dark" />

      {/* Stacked Preloaded Native WebP Background Images with Instant GPU Crossfade */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {slides.map((slide, idx) => {
          const isActive = idx === currentIndex;
          return (
            <img
              key={slide.id}
              src={slide.image}
              alt={slide.alt}
              loading="eager"
              decoding={idx === 0 ? 'sync' : 'async'}
              fetchPriority={idx === 0 ? 'high' : 'low'}
              onError={(e) => handleImageFallback(e, APP_IMAGES.heroProfessionals)}
              aria-hidden={!isActive}
              className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ease-out will-change-transform ${
                isActive ? 'opacity-100 scale-[1.01] z-[1]' : 'opacity-0 scale-105 z-0 pointer-events-none'
              }`}
            />
          );
        })}

        {/* Emerald & Slate Multilayered Atmospheric Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-emerald-950/35 z-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent z-10" />
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl z-10 pointer-events-none" />
        <div className="absolute top-1/2 right-0 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-3xl z-10 pointer-events-none" />
      </div>

      {/* Content Area */}
      <div className="relative z-20 px-6 sm:px-12 lg:px-16 pt-16 pb-12 lg:py-20 max-w-5xl my-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6 lg:space-y-8"
          >
            {/* Clean Eyebrow Label (No decorative dot) */}
            <p className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-emerald-300 font-mono">
              {currentSlide.eyebrow}
            </p>

            {/* Headline with Emerald Brand Highlight */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.1] font-sans">
              {currentSlide.title}{' '}
              <span className="text-emerald-400 neon-emerald-text">
                {currentSlide.highlightText}
              </span>
            </h1>

            {/* Subtitle Description */}
            <p className="text-sm sm:text-base lg:text-lg text-slate-200 max-w-3xl font-normal leading-relaxed">
              {currentSlide.subtitle}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <motion.button
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab(currentSlide.primaryActionTab)}
                className="px-7 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm neon-emerald-btn transition-all flex items-center gap-3 cursor-pointer group/btn"
              >
                <FileCheck className="w-5 h-5 text-emerald-100 group-hover/btn:scale-110 transition-transform" />
                <span>{currentSlide.primaryActionText}</span>
                <ArrowRight className="w-4 h-4 text-emerald-100 group-hover/btn:translate-x-1 transition-transform" />
              </motion.button>

              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab(currentSlide.secondaryActionTab)}
                className="px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-xl border border-white/25 text-white font-extrabold text-sm transition-all flex items-center gap-2.5 cursor-pointer shadow-lg"
              >
                <span>{currentSlide.secondaryActionText}</span>
              </motion.button>
            </div>

            {/* Bottom Stat Line */}
            <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-bold text-emerald-300 tabular-nums">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{currentSlide.statsTag}</span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-300 font-normal">Accès direct 24h/7j</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Controls & Scroll Down Indicator */}
      <div className="relative z-20 px-6 sm:px-12 pb-8 flex items-end justify-between">
        <button
          onClick={scrollToNextSection}
          className="flex items-center gap-2.5 text-xs font-bold text-slate-300 hover:text-emerald-300 transition cursor-pointer group"
        >
          <motion.div
            animate={{ y: [0, 4, 0] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
            className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-700/80 flex items-center justify-center group-hover:border-emerald-500 group-hover:bg-emerald-500/20 transition"
          >
            <ChevronDown className="w-4 h-4 text-slate-300 group-hover:text-emerald-300" />
          </motion.div>
          <span className="hidden sm:inline tracking-wider uppercase text-[10px]">
            Découvrir les offres
          </span>
        </button>

        {/* Manual Arrow Controls & Progress Bars */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Aller à la diapositive ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  currentIndex === idx
                    ? 'w-10 bg-gradient-to-r from-emerald-400 to-teal-300'
                    : 'w-2.5 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 ml-2">
            <button
              onClick={handlePrev}
              aria-label="Slide précédente"
              className="w-10 h-10 rounded-xl bg-slate-900/80 hover:bg-emerald-600 text-white flex items-center justify-center backdrop-blur-xl border border-white/20 transition cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={handleNext}
              aria-label="Slide suivante"
              className="w-10 h-10 rounded-xl bg-slate-900/80 hover:bg-emerald-600 text-white flex items-center justify-center backdrop-blur-xl border border-white/20 transition cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
