import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Quote, ChevronLeft, ChevronRight, Star, CheckCircle2, Building2, Briefcase } from 'lucide-react';
import romaricPortrait from '../assets/images/romaric_portrait_1785319242446.jpg';
import thomasPortrait from '../assets/images/thomas_portrait_1785319258090.jpg';
import cameroonTeamImg from '../assets/images/cameroon_office_team_1797261938820.jpg';
import doualaMeetingImg from '../assets/images/douala_pme_meeting_1797261940103.jpg';

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  companyOrCity: string;
  avatarUrl: string;
  type: 'Candidat' | 'Entreprise';
  quote: string;
  badgeText: string;
  rating: number;
}

const testimonials: Testimonial[] = [
  {
    id: '1',
    name: 'Arnaud Mbarga',
    role: 'Ingénieur Télécom & Réseaux',
    companyOrCity: 'Douala, Cameroun',
    avatarUrl: thomasPortrait,
    type: 'Candidat',
    quote:
      "J'ai déposé mon CV en PDF sur Mboko Jobs un lundi. Le mercredi suivant, l'équipe RH me contactait pour me dire que mon profil avait été transmis à un sous-traitant télécom à Douala. J'ai signé mon CDI en moins de deux semaines.",
    badgeText: 'CDI décroché à Douala',
    rating: 5,
  },
  {
    id: '2',
    name: 'Mireille Kengne',
    role: 'Directrice Générale, Kumba Tech',
    companyOrCity: 'Yaoundé - Bastos',
    avatarUrl: cameroonTeamImg,
    type: 'Entreprise',
    quote:
      "Notre TPE n'avait ni le temps ni les ressources pour filtrer 200 candidatures. Mboko Jobs nous a créé un mini-site vitrine et présélectionné 5 candidats qualifiés. Nous avons recruté notre Responsable Marketing en 10 jours.",
    badgeText: 'Recrutement PME réussi',
    rating: 5,
  },
  {
    id: '3',
    name: 'Ephraïm Njoya',
    role: 'Analyste Données → Assistant RH',
    companyOrCity: 'Garoua, Cameroun',
    avatarUrl: romaricPortrait,
    type: 'Candidat',
    quote:
      "Le service de réécriture de CV de Mboko Jobs a structuré mon parcours et mis en valeur mes stages en statistiques. J'ai été retenu pour un stage professionnel rémunéré converti aujourd'hui en contrat.",
    badgeText: 'Stage converti en emploi',
    rating: 5,
  },
  {
    id: '4',
    name: 'Samuel Pouhe',
    role: 'Fondateur, Simbock Agro & Services',
    companyOrCity: 'Bafoussam / Yaoundé',
    avatarUrl: doualaMeetingImg,
    type: 'Entreprise',
    quote:
      'Grâce à notre mini-site vitrine hébergé sur Mboko Jobs, nos clients et partenaires nous contactent directement par WhatsApp. Une visibilité moderne, accessible et adaptée aux réalités du marché camerounais.',
    badgeText: 'Visibilité & prospects WhatsApp',
    rating: 5,
  },
];

export const SuccessStoriesCarousel: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % testimonials.length);
    }, 6500);
    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const handleNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % testimonials.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + testimonials.length) % testimonials.length);
  };

  const current = testimonials[currentIndex];

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-3xl bg-white border border-emerald-500/20 neon-emerald-ring p-6 sm:p-10 transition-all duration-300"
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
    >
      <div className="absolute top-0 right-0 w-72 h-72 bg-emerald-500/5 blur-[90px] rounded-full pointer-events-none" />

      <div className="relative z-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-700 font-mono mb-1.5">
              Témoignages & Retours d'Expérience
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Ils Ont Réussi Avec Mboko Jobs
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
              Découvrez les parcours de nos candidats recrutés et des entreprises accompagnées.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handlePrev}
              className="p-3 rounded-xl bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-700 transition border border-slate-200 cursor-pointer shadow-xs active:scale-95"
              aria-label="Témoignage précédent"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={handleNext}
              className="p-3 rounded-xl bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-700 transition border border-slate-200 cursor-pointer shadow-xs active:scale-95"
              aria-label="Témoignage suivant"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Carousel Body */}
        <div className="min-h-[220px] flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -32 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              {/* Identity Card */}
              <div className="lg:col-span-4 flex flex-col items-center sm:items-start text-center sm:text-left space-y-3 bg-gradient-to-br from-slate-50 to-emerald-50/40 p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="relative">
                  <img
                    src={current.avatarUrl}
                    alt={current.name}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-emerald-500 shadow-md"
                  />
                  <div className="absolute -bottom-2 -right-2 bg-emerald-600 text-white p-1.5 rounded-xl shadow-md border border-white">
                    {current.type === 'Candidat' ? (
                      <Briefcase className="w-4 h-4" />
                    ) : (
                      <Building2 className="w-4 h-4" />
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-black text-slate-900">{current.name}</h3>
                  <p className="text-xs text-emerald-700 font-extrabold">{current.role}</p>
                  <p className="text-[11px] text-slate-500 font-medium">{current.companyOrCity}</p>
                </div>

                <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-800 font-bold pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{current.badgeText}</span>
                </div>
              </div>

              {/* Quote Content */}
              <div className="lg:col-span-8 space-y-4 relative">
                <Quote className="w-12 h-12 text-emerald-100 absolute -top-4 -left-3 -z-10 transform -scale-x-100" />

                <div className="flex items-center gap-1">
                  {[...Array(current.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-emerald-500 fill-emerald-500" />
                  ))}
                </div>

                <p className="text-slate-800 text-sm sm:text-base font-semibold leading-relaxed">
                  « {current.quote} »
                </p>

                <div className="pt-2 text-xs text-slate-500 font-mono flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Expérience vérifiée · Mboko Jobs Cameroun</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Indicators */}
        <div className="flex items-center justify-center gap-2 pt-2">
          {testimonials.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                index === currentIndex
                  ? 'w-8 bg-gradient-to-r from-emerald-600 to-teal-500 shadow-sm'
                  : 'w-2.5 bg-slate-200 hover:bg-slate-300'
              }`}
              aria-label={`Aller au témoignage ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </motion.section>
  );
};
