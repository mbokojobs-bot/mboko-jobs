import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Quote, ChevronLeft, ChevronRight, Star, CheckCircle2, Building2, Briefcase } from 'lucide-react';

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
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    type: 'Candidat',
    quote: 'J\'ai déposé mon CV en PDF sur Mboko Jobs un lundi. Le mercredi suivant, l\'équipe RH me contactait pour me dire que mon profil avait été transmis à un sous-traitant télécom à Douala. J\'ai signé mon CDI en moins de deux semaines !',
    badgeText: 'CDI Décroché à Douala',
    rating: 5
  },
  {
    id: '2',
    name: 'Mireille Kengne',
    role: 'Directrice Générale, Kumba Tech',
    companyOrCity: 'Yaoundé - Bastos',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    type: 'Entreprise',
    quote: 'Notre TPE n\'avait ni le temps ni les ressources pour filtrer 200 candidatures. Mboko Jobs nous a créé un mini-site vitrine et présélectionné 5 candidats ultra-qualifiés. Nous avons recruté notre Responsable Marketing en 10 jours.',
    badgeText: 'Recrutement PME Réussi',
    rating: 5
  },
  {
    id: '3',
    name: 'Ephraïm Njoya',
    role: 'Stagiaire Data Analyst → Assistant RH',
    companyOrCity: 'Garoua, Cameroun',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    type: 'Candidat',
    quote: 'Le service de réécriture de CV de Mboko Jobs a littéralement transformé ma candidature. Ma formation en statistiques a été mise en valeur et j\'ai été retenu pour un stage professionnel rémunéré converti aujourd\'hui en contrat.',
    badgeText: 'Stage Converti en Emploi',
    rating: 5
  },
  {
    id: '4',
    name: 'Samuel Pouhe',
    role: 'Fondateur, Simbock Agro & Services',
    companyOrCity: 'Bafoussam / Yaoundé',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
    type: 'Entreprise',
    quote: 'Grâce à notre mini-site vitrine hébergé sur Mboko Jobs, nos clients et partenaires nous contactent directement par WhatsApp. Une visibilité moderne, abordable et parfaitement adaptée aux réalités du marché camerounais.',
    badgeText: 'Visibilité & Prospects WhatsApp',
    rating: 5
  }
];

export const SuccessStoriesCarousel: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % testimonials.length);
    }, 6000);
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
    <section 
      className="relative overflow-hidden rounded-3xl bg-white/80 backdrop-blur-xl border border-emerald-500/20 p-6 sm:p-10 shadow-xl shadow-slate-200/50 hover:border-orange-400/40 transition-all duration-300 ring-1 ring-emerald-500/10"
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
    >
      {/* Background soft ambient glowing circles */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-orange-500/10 blur-[90px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/10 blur-[90px] rounded-full pointer-events-none"></div>

      <div className="relative z-10 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-extrabold border border-orange-200 mb-2">
              <Star className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
              <span>Témoignages & Succès Authentiques</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Ils Ont Réussi Avec Mboko Jobs
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              Découvrez les parcours de nos candidats recrutés et des entreprises accompagnées.
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handlePrev}
              className="p-3 rounded-xl bg-slate-100 hover:bg-orange-500 hover:text-white text-slate-700 transition border border-slate-200 cursor-pointer shadow-xs active:scale-95"
              aria-label="Témoignage précédent"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={handleNext}
              className="p-3 rounded-xl bg-slate-100 hover:bg-orange-500 hover:text-white text-slate-700 transition border border-slate-200 cursor-pointer shadow-xs active:scale-95"
              aria-label="Témoignage suivant"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Carousel Body with AnimatePresence */}
        <div className="min-h-[220px] flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              {/* User Avatar & Identity Card */}
              <div className="lg:col-span-4 flex flex-col items-center sm:items-start text-center sm:text-left space-y-3 bg-gradient-to-br from-slate-50 to-emerald-50/40 p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="relative">
                  <img
                    src={current.avatarUrl}
                    alt={current.name}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-orange-400 shadow-md"
                  />
                  <div className="absolute -bottom-2 -right-2 bg-emerald-600 text-white p-1.5 rounded-xl shadow-md border border-white">
                    {current.type === 'Candidat' ? <Briefcase className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-black text-slate-900">{current.name}</h3>
                  <p className="text-xs text-orange-600 font-extrabold">{current.role}</p>
                  <p className="text-[11px] text-slate-500 font-medium">{current.companyOrCity}</p>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 text-[11px] font-extrabold rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{current.badgeText}</span>
                </div>
              </div>

              {/* Quote Content */}
              <div className="lg:col-span-8 space-y-4 relative">
                <Quote className="w-12 h-12 text-orange-200/80 absolute -top-4 -left-3 -z-10 transform -scale-x-100" />
                
                {/* Rating Stars */}
                <div className="flex items-center gap-1">
                  {[...Array(current.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-orange-400 fill-orange-400" />
                  ))}
                </div>

                <p className="text-slate-800 text-sm sm:text-base font-semibold leading-relaxed italic">
                  « {current.quote} »
                </p>

                <div className="pt-2 text-xs text-slate-500 font-mono flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Expérience vérifiée par Mboko Jobs Cameroun</span>
                </div>
              </div>

            </motion.div>
          </AnimatePresence>
        </div>

        {/* Indicators Dots */}
        <div className="flex items-center justify-center gap-2 pt-2">
          {testimonials.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                index === currentIndex 
                  ? 'w-8 bg-gradient-to-r from-orange-500 to-orange-600 shadow-sm' 
                  : 'w-2.5 bg-slate-200 hover:bg-slate-300'
              }`}
              aria-label={`Aller au témoignage ${index + 1}`}
            />
          ))}
        </div>

      </div>
    </section>
  );
};
