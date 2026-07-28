import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronLeft, 
  ChevronRight, 
  FileCheck, 
  Building2, 
  Award, 
  ArrowRight, 
  ShieldCheck,
  ChevronDown,
  Sparkles,
  Zap,
  Globe,
  Briefcase
} from 'lucide-react';
import { ThreeDHeroBackground } from './ThreeDHeroBackground';
import logoImg from '../assets/images/mboko_jobs_logo_1785221201633.jpg';

export interface SlideData {
  id: string;
  badge: string;
  title: string;
  highlightText: string;
  subtitle: string;
  image: string;
  primaryActionText: string;
  primaryActionTab: string;
  secondaryActionText: string;
  secondaryActionTab: string;
  statsTag: string;
}

const slides: SlideData[] = [
  {
    id: 'slide-1',
    badge: 'Plateforme N°1 Emploi & Recrutement au Cameroun',
    title: 'Connectez vos compétences aux',
    highlightText: 'meilleures PME locales',
    subtitle: 'Mboko Jobs simplifie le recrutement de proximité à Yaoundé, Douala, Bafoussam et Garoua. Déposez votre CV vérifié en 2 minutes.',
    image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1600&auto=format&fit=crop&q=80',
    primaryActionText: 'Déposer mon CV (Gratuit)',
    primaryActionTab: 'admission',
    secondaryActionText: 'Offres & Concours',
    secondaryActionTab: 'annonces-concours',
    statsTag: '1 250+ CVs transmis ce mois'
  },
  {
    id: 'slide-2',
    badge: 'Arrêtés Officiels MINFOPRA & Concours Publics',
    title: 'Postulez aux concours administratifs et',
    highlightText: "recrutements d'État 2026",
    subtitle: 'Accédez en direct aux arrêtés officiels des concours administratifs, ENAM, Police, Santé et Enseignement avec dossiers de candidature guidés.',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=1600&auto=format&fit=crop&q=80',
    primaryActionText: 'Voir les Concours 2026',
    primaryActionTab: 'annonces-concours',
    secondaryActionText: 'Conseils Carrière',
    secondaryActionTab: 'conseils',
    statsTag: '100% Arrêtés Officiels Vérifiés'
  },
  {
    id: 'slide-3',
    badge: 'Services Recruteurs & PME Camerounaises',
    title: 'Gagnez du temps et trouvez vos',
    highlightText: 'futurs talents RH qualifiés',
    subtitle: 'Exprimez vos besoins en personnel sous-traité, permanents ou stagiaires. Notre équipe RH présélectionne les candidats sur mesure.',
    image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1600&auto=format&fit=crop&q=80',
    primaryActionText: 'Chercher du Personnel',
    primaryActionTab: 'demandes-entreprises',
    secondaryActionText: 'Créer un Mini-site Vitrine',
    secondaryActionTab: 'visibilite',
    statsTag: '180+ PME Partenaires Actives'
  }
];

interface HeroSliderProps {
  setActiveTab: (tab: string) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ setActiveTab }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 7000);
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
      window.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' });
    }
  };

  const currentSlide = slides[currentIndex];

  return (
    <section className="relative w-full min-h-[85vh] lg:min-h-[90vh] rounded-3xl lg:rounded-[36px] overflow-hidden shadow-2xl border border-slate-800/90 mb-10 bg-slate-950 group flex flex-col justify-between">
      
      {/* 3D Interactive Three.js Particles Mesh Canvas */}
      <ThreeDHeroBackground theme="dark" />

      {/* Background Slideshow with Crossfade & Dynamic Scale */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: 1, scale: 1.02 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url('${currentSlide.image}')` }}
          />
        </AnimatePresence>
        
        {/* Luxury Multilayered Gradient & Lighting Glare Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-slate-950/40 z-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent z-10" />
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-orange-500/15 rounded-full blur-3xl z-10 pointer-events-none" />
        <div className="absolute top-1/2 right-0 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-3xl z-10 pointer-events-none" />
      </div>

      {/* Top Bar inside Fullscreen Hero */}
      <div className="relative z-20 px-6 sm:px-10 pt-8 flex items-center justify-between">
        {/* Real PNG Brand Badge */}
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-xl border border-emerald-500/30 text-white text-xs font-bold shadow-lg">
          <img 
            src={logoImg} 
            alt="Mboko Jobs Logo" 
            className="w-5 h-5 rounded-full object-cover border border-emerald-400/50" 
          />
          <span className="text-emerald-400 font-black">Mboko Jobs</span>
          <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider hidden sm:inline">| Plateforme RH Cameroun</span>
        </div>

        {/* Live Status indicator */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-[11px] font-extrabold shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="hidden sm:inline">Portail Mis à jour 2026</span>
          <span className="sm:hidden">2026</span>
        </div>
      </div>

      {/* Content Area - Fullscreen Centered Experience */}
      <div className="relative z-20 px-6 sm:px-12 lg:px-16 py-12 lg:py-20 max-w-5xl my-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6 lg:space-y-8"
          >
            {/* Real Logo Tag + Badge */}
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 text-white text-xs font-black shadow-xl">
              <img src={logoImg} alt="Logo" className="w-4 h-4 rounded-full object-cover" />
              <span className="text-amber-300">{currentSlide.badge}</span>
            </div>

            {/* Headline with Glowing Gradient */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.12] font-sans">
              {currentSlide.title}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-emerald-400 drop-shadow-sm">
                {currentSlide.highlightText}
              </span>
            </h1>

            {/* Subtitle Description */}
            <p className="text-sm sm:text-base lg:text-lg text-slate-200 max-w-3xl font-medium leading-relaxed drop-shadow-xs">
              {currentSlide.subtitle}
            </p>

            {/* Interactive Luxury CTA Actions */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => setActiveTab(currentSlide.primaryActionTab)}
                className="px-7 py-4 rounded-2xl bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold text-sm shadow-2xl shadow-orange-500/35 transition-all transform hover:-translate-y-1 active:translate-y-0 flex items-center gap-3 cursor-pointer group/btn"
              >
                <FileCheck className="w-5 h-5 text-orange-100 group-hover/btn:scale-110 transition-transform" />
                <span>{currentSlide.primaryActionText}</span>
                <ArrowRight className="w-4 h-4 text-orange-200 group-hover/btn:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={() => setActiveTab(currentSlide.secondaryActionTab)}
                className="px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-xl border border-white/25 text-white font-extrabold text-sm transition-all transform hover:-translate-y-1 active:translate-y-0 flex items-center gap-2.5 cursor-pointer shadow-lg"
              >
                <span>{currentSlide.secondaryActionText}</span>
              </button>
            </div>

            {/* Bottom Real Stat Tag */}
            <div className="pt-2 flex items-center gap-3 text-xs font-bold text-emerald-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{currentSlide.statsTag}</span>
              <span className="text-slate-500">•</span>
              <span className="text-slate-300 font-normal">Accès instantané 24h/7j</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Fullscreen Bottom Controls & Scroll Down Indicator */}
      <div className="relative z-20 px-6 sm:px-12 pb-8 flex items-end justify-between">
        
        {/* Scroll Down Indicator */}
        <button
          onClick={scrollToNextSection}
          className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-orange-400 transition cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-700/80 flex items-center justify-center group-hover:border-orange-500 group-hover:bg-orange-500/20 transition">
            <ChevronDown className="w-4 h-4 text-slate-300 group-hover:text-orange-400 animate-bounce" />
          </div>
          <span className="hidden sm:inline tracking-wider uppercase text-[10px]">Découvrir les offres</span>
        </button>

        {/* Manual Arrow Controls & Dots */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Sauter à la slide ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  currentIndex === idx 
                    ? 'w-10 bg-gradient-to-r from-orange-500 to-amber-400' 
                    : 'w-2.5 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 ml-2">
            <button
              onClick={handlePrev}
              aria-label="Slide précédente"
              className="w-10 h-10 rounded-xl bg-slate-900/80 hover:bg-orange-500 text-white flex items-center justify-center backdrop-blur-xl border border-white/20 transition cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={handleNext}
              aria-label="Slide suivante"
              className="w-10 h-10 rounded-xl bg-slate-900/80 hover:bg-orange-500 text-white flex items-center justify-center backdrop-blur-xl border border-white/20 transition cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};
