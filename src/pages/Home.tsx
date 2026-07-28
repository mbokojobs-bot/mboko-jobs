import React, { useEffect, useState, useRef } from 'react';
import { 
  FileCheck, 
  Building2, 
  Globe, 
  CheckCircle2, 
  ShieldCheck, 
  Zap, 
  Users, 
  ArrowRight, 
  Sparkles, 
  Target, 
  Award, 
  ChevronRight,
  TrendingUp,
  BarChart3,
  Briefcase,
  Search
} from 'lucide-react';
import { motion, useInView } from 'motion/react';
import heroImg from '../assets/images/african_professionals_hero_1785214482092.jpg';
import parabolaImg from '../assets/images/telecom_parabola_graphic_1785214493893.jpg';
import { AiCareerAssistant } from '../components/AiCareerAssistant';
import { JobSearchBar } from '../components/JobSearchBar';
import { SuccessStoriesCarousel } from '../components/SuccessStoriesCarousel';
import { StatsSection } from '../components/StatsSection';
import { HeroSlider } from '../components/HeroSlider';
import { ThreeDTiltCard } from '../components/ThreeDTiltCard';
import logoImg from '../assets/images/mboko_jobs_logo_1785221201633.jpg';
import { CompanyMiniSite, RecruitmentEvent } from '../types';

interface CounterProps {
  from?: number;
  to: number;
  duration?: number;
  suffix?: string;
  prefix?: string;
}

const AnimatedCounter: React.FC<CounterProps> = ({ from = 0, to, duration = 2, suffix = '', prefix = '' }) => {
  const [count, setCount] = useState(from);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-20px" });

  useEffect(() => {
    if (!isInView) return;

    let startTimestamp: number | null = null;
    const durationMs = duration * 1000;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / durationMs, 1);
      // Ease out cubic function for smooth incrementation
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentCount = Math.floor(from + easeOut * (to - from));
      
      setCount(currentCount);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setCount(to);
      }
    };

    requestAnimationFrame(step);
  }, [isInView, from, to, duration]);

  return (
    <span ref={ref} className="font-mono">
      {prefix}{count.toLocaleString('fr-FR')}{suffix}
    </span>
  );
};

interface HomeProps {
  setActiveTab: (tab: string) => void;
  onSelectMiniSite?: (slug: string) => void;
  onSearchFromHome?: (keywords: string, location: string) => void;
}

export const Home: React.FC<HomeProps> = ({ setActiveTab, onSelectMiniSite, onSearchFromHome }) => {
  const [stats, setStats] = useState({
    cvsProcessed: 1420,
    partnerCompanies: 185,
    eventsOrganized: 28,
    successfulMatches: 640
  });

  const [featuredMiniSites, setFeaturedMiniSites] = useState<CompanyMiniSite[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<RecruitmentEvent[]>([]);

  useEffect(() => {
    fetch('/api/stats')
      .then(res => res.json())
      .then(data => {
        if (data.success) setStats(data.stats);
      })
      .catch(console.error);

    fetch('/api/visibilite')
      .then(res => res.json())
      .then(data => {
        if (data.success) setFeaturedMiniSites(data.miniSites.slice(0, 3));
      })
      .catch(console.error);

    fetch('/api/evenements')
      .then(res => res.json())
      .then(data => {
        if (data.success) setUpcomingEvents(data.events.slice(0, 2));
      })
      .catch(console.error);
  }, []);

  const handleHomeSearch = (keywords: string, location: string) => {
    if (onSearchFromHome) {
      onSearchFromHome(keywords, location);
    } else {
      setActiveTab('annonces-concours');
    }
  };

  return (
    <div className="pb-12">
      
      {/* HERO SLIDER WITH AFRICAN PROFESSIONALS & DYNAMIC BANNER - 100% FULL WIDTH */}
      <HeroSlider setActiveTab={setActiveTab} />

      {/* PAGE SUB-SECTIONS CONSTRAINED IN MAX-W-7XL */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 pt-4">

        {/* QUICK JOB SEARCH BAR INTEGRATION */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-3 text-center sm:text-left">
          <h2 className="text-xl font-black text-slate-900 flex items-center justify-center sm:justify-start gap-2">
            <Search className="w-5 h-5 text-orange-500" />
            Recherche Rapide d'Offres & Concours au Cameroun
          </h2>
          <p className="text-xs text-slate-500 font-medium">Filtrez par poste, ville ou catégorie et accédez aux dernières annonces</p>
        </div>
        <JobSearchBar
          onSearch={(kw, loc) => handleHomeSearch(kw, loc)}
        />
      </motion.div>

      {/* ANIMATED GROWTH STATISTICS SECTION */}
      <StatsSection />
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.6 }}
        className="bg-white/80 backdrop-blur-xl border border-emerald-500/20 rounded-3xl p-6 sm:p-10 shadow-xl shadow-slate-200/50 hover:border-orange-400/40 hover:shadow-orange-500/10 transition-all duration-300 ring-1 ring-emerald-500/10"
      >
        <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold border border-emerald-200">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Croissance & Impact Mboko Jobs au Cameroun</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            Les Chiffres de Notre Réussite Communes
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm font-medium">
            Des chiffres en constante évolution pour connecter le vivier de talents camerounais aux opportunités réelles.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
          
          <div className="p-3 space-y-2">
            <div className="w-10 h-10 mx-auto rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 mb-2 shadow-xs">
              <FileCheck className="w-5 h-5" />
            </div>
            <div className="text-3xl sm:text-4xl font-black text-orange-500">
              <AnimatedCounter to={stats.cvsProcessed} suffix="+" duration={2.2} />
            </div>
            <div className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">
              CV Traités & Transmis
            </div>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block">Profils vérifiés et orientés</p>
          </div>

          <div className="p-3 pt-5 md:pt-3 space-y-2">
            <div className="w-10 h-10 mx-auto rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 mb-2 shadow-xs">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="text-3xl sm:text-4xl font-black text-emerald-600">
              <AnimatedCounter to={stats.partnerCompanies} suffix="+" duration={2} />
            </div>
            <div className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">
              Entreprises Partenaires
            </div>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block">TPE, PME & Grandes structures</p>
          </div>

          <div className="p-3 pt-5 md:pt-3 space-y-2">
            <div className="w-10 h-10 mx-auto rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 mb-2 shadow-xs">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="text-3xl sm:text-4xl font-black text-orange-500">
              <AnimatedCounter to={stats.successfulMatches} suffix="+" duration={2.4} />
            </div>
            <div className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">
              Mises en Relation RH
            </div>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block">Recrutements directs réussis</p>
          </div>

          <div className="p-3 pt-5 md:pt-3 space-y-2">
            <div className="w-10 h-10 mx-auto rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 mb-2 shadow-xs">
              <Award className="w-5 h-5" />
            </div>
            <div className="text-3xl sm:text-4xl font-black text-emerald-600">
              <AnimatedCounter to={98} suffix="%" duration={1.8} />
            </div>
            <div className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">
              Satisfaction Clients
            </div>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block">Avis positifs candidats & RH</p>
          </div>

        </div>
      </motion.section>

      {/* BLOC POUR CANDIDATS & BLOC POUR ENTREPRISES */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Candidates Block */}
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.5 }}
          className="bg-white/80 backdrop-blur-xl border border-emerald-500/20 hover:border-orange-400/50 rounded-3xl p-6 md:p-8 flex flex-col justify-between space-y-6 shadow-xl shadow-slate-200/50 hover:shadow-2xl hover:shadow-orange-500/10 transition-all duration-300 ring-1 ring-emerald-500/5"
        >
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-100 border border-orange-200 flex items-center justify-center text-orange-600 shadow-xs">
              <Users className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">Pour les Candidats</h2>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Que vous soyez jeune diplômé, professionnel expérimenté ou à la recherche d'un stage académique, Mboko Jobs est votre alliée pour décrocher votre prochain contrat.
            </p>
            <ul className="space-y-2.5 text-xs text-slate-700 font-semibold">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Dépôt rapide de CV en PDF transmis directement aux recruteurs</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Service de réécriture professionnelle de CV et lettre de motivation</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Participation gratuite aux salons et webinars de recrutement</span>
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('admission')}
              className="py-2.5 px-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs transition shadow-md shadow-orange-500/20 hover:scale-105 cursor-pointer"
            >
              Déposer mon CV
            </button>
            <button
              onClick={() => setActiveTab('conseils')}
              className="py-2.5 px-4 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-bold hover:bg-emerald-100 transition cursor-pointer"
            >
              Découvrir les conseils
            </button>
            <button
              onClick={() => setActiveTab('services')}
              className="py-2.5 px-4 bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-200 transition cursor-pointer"
            >
              Faire rédiger mon CV
            </button>
          </div>
        </motion.div>

        {/* Employers Block */}
        <motion.div 
          initial={{ opacity: 0, x: 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.5 }}
          className="bg-white/80 backdrop-blur-xl border border-emerald-500/20 hover:border-emerald-500/50 rounded-3xl p-6 md:p-8 flex flex-col justify-between space-y-6 shadow-xl shadow-slate-200/50 hover:shadow-2xl hover:shadow-emerald-500/10 transition-all duration-300 ring-1 ring-emerald-500/5"
        >
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-xs">
              <Building2 className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">Pour les Entreprises</h2>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              TPE, PME, ONG ou gérants sans site web : Mboko Jobs vous accompagne pour calibrer vos besoins RH, présélectionner les meilleurs profils et vous donner une visibilité digitale moderne.
            </p>
            <ul className="space-y-2.5 text-xs text-slate-700 font-semibold">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0" />
                <span>Calibration précise du besoin et présélection de CV qualifiés</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0" />
                <span>Création de mini-sites vitrines dédiés avec bouton WhatsApp direct</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0" />
                <span>Organisation de job datings et événements de recrutement sur-mesure</span>
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('demandes-entreprises')}
              className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition shadow-md shadow-emerald-600/20 hover:scale-105 cursor-pointer"
            >
              Faire une demande de recrutement
            </button>
            <button
              onClick={() => setActiveTab('visibilite')}
              className="py-2.5 px-4 bg-orange-50 text-orange-700 border border-orange-200/80 rounded-xl text-xs font-bold hover:bg-orange-100 transition cursor-pointer"
            >
              Demander un mini-site PME
            </button>
          </div>
        </motion.div>

      </section>

      {/* SUCCESS STORIES TESTIMONIALS CAROUSEL */}
      <SuccessStoriesCarousel />

      {/* NOS AMBITIONS - INSPIRED BY FRANCE TRAVAIL */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.5 }}
        className="bg-gradient-to-br from-slate-50 via-emerald-50/20 to-orange-50/20 border border-emerald-500/20 rounded-3xl p-8 md:p-10 space-y-8 shadow-xl shadow-slate-200/40 ring-1 ring-emerald-500/10"
      >
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-extrabold text-orange-600 uppercase tracking-wider font-mono">
            Notre Vision & Engagements RH
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            Mboko Jobs : Votre Partenaire RH à Long Terme
          </h2>
          <p className="text-slate-600 text-xs font-medium">
            Inspiré des meilleurs standards d'intermédiation sur le marché du travail, nous nous engageons à faciliter chaque étape du recrutement.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-md hover:border-orange-400 hover:shadow-xl transition duration-300"
          >
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 font-bold shadow-xs">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">1. Identifier vos Besoins</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Nous étudions précisément la fiche de poste, le contexte culturel de l'entreprise et les compétences techniques ou comportementales requises.
            </p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-md hover:border-emerald-400 hover:shadow-xl transition duration-300"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">2. Connaître vos Préoccupations</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Nous comprenons les défis des TPE/PME camerounaises : budget limité, besoin de réactivité, rétention des talents et procédures d'embauche.
            </p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-md hover:border-orange-400 hover:shadow-xl transition duration-300"
          >
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 font-bold shadow-xs">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">3. Devenir votre Partenaire RH</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Un accompagnement continu de la pré-sélection des profils jusqu'à l'intégration du candidat dans vos équipes.
            </p>
          </motion.div>
        </div>
      </motion.section>

      {/* AI CAREER ASSISTANT WIDGET INTEGRATION */}
      <AiCareerAssistant />

      {/* FEATURED MINI-SITES SHOWCASE */}
      {featuredMiniSites.length > 0 && (
        <motion.section 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.5 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Entreprises & Mini-Sites à la Une</h2>
              <p className="text-xs text-slate-500 font-medium">Découvrez les PME partenaires hébergées sur Mboko Jobs</p>
            </div>
            <button
              onClick={() => setActiveTab('visibilite')}
              className="text-xs font-bold text-orange-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Voir tous les mini-sites <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredMiniSites.map((site) => (
              <motion.div 
                key={site.id}
                whileHover={{ y: -4 }}
                onClick={() => onSelectMiniSite ? onSelectMiniSite(site.slug) : setActiveTab('visibilite')}
                className="bg-white/80 backdrop-blur-xl border border-slate-200/90 rounded-2xl overflow-hidden hover:border-orange-400 hover:shadow-2xl hover:shadow-orange-500/10 transition duration-300 cursor-pointer flex flex-col justify-between p-5 space-y-4 shadow-lg ring-1 ring-emerald-500/5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <img src={site.logoUrl} alt={site.companyName} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-sm" />
                    {site.isVerified && (
                      <span className="bg-emerald-50 text-emerald-800 text-[10px] font-extrabold px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Vérifiée
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base">{site.companyName}</h3>
                    <p className="text-xs text-orange-600 font-bold">{site.domain}</p>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 font-medium">{site.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-500 font-medium">{site.location}</span>
                  <span className="text-orange-600 font-extrabold flex items-center gap-1">
                    Voir la vitrine <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>
      )}

      {/* UPCOMING RECRUITMENT EVENTS */}
      {upcomingEvents.length > 0 && (
        <motion.section 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.5 }}
          className="bg-white/80 backdrop-blur-xl border border-emerald-500/20 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl shadow-slate-200/40 ring-1 ring-emerald-500/5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Événements de Recrutement à Venir</h2>
              <p className="text-xs text-slate-500 font-medium">Salons d'emploi, job datings et ateliers carrière</p>
            </div>
            <button
              onClick={() => setActiveTab('evenements')}
              className="text-xs font-bold text-orange-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Tous les événements <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {upcomingEvents.map((evt) => (
              <div key={evt.id} className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between hover:bg-white hover:border-orange-300 hover:shadow-md transition">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      {evt.format}
                    </span>
                    <span className="text-xs text-slate-500 font-mono font-medium">{evt.date} • {evt.time}</span>
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-sm">{evt.title}</h3>
                  <p className="text-xs text-slate-600 font-medium">{evt.location}</p>
                </div>
                <button
                  onClick={() => setActiveTab('evenements')}
                  className="py-2.5 px-4 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-xl text-xs shadow-md shadow-orange-500/20 transition cursor-pointer whitespace-nowrap"
                >
                  S'inscrire
                </button>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      </div>
    </div>
  );
};

