import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Users,
  ArrowRight,
  Target,
  Award,
  ChevronRight,
  Search,
  FileText,
  UserCheck,
  MessageSquare,
} from 'lucide-react';
import { motion } from 'motion/react';
import { JobSearchBar } from '../components/JobSearchBar';
import { SuccessStoriesCarousel } from '../components/SuccessStoriesCarousel';
import { StatsSection } from '../components/StatsSection';
import { SectorTrendsChart } from '../components/SectorTrendsChart';
import { HeroSlider } from '../components/HeroSlider';
import { CompanyMiniSite, RecruitmentEvent } from '../types';
import { safeFetchJson } from '../lib/api';
import { APP_IMAGES, handleImageFallback, resolveOptimizedImage } from '../lib/images';

interface HomeProps {
  setActiveTab: (tab: string) => void;
  onSelectMiniSite?: (slug: string) => void;
  onSearchFromHome?: (
    keywords: string,
    location: string,
    contractType?: string,
    sector?: string
  ) => void;
}

export const Home: React.FC<HomeProps> = ({ setActiveTab, onSelectMiniSite, onSearchFromHome }) => {
  const [featuredMiniSites, setFeaturedMiniSites] = useState<CompanyMiniSite[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<RecruitmentEvent[]>([]);

  useEffect(() => {
    safeFetchJson('/api/visibilite').then((data) => {
      if (data?.success && Array.isArray(data.miniSites)) setFeaturedMiniSites(data.miniSites.slice(0, 3));
    });

    safeFetchJson('/api/evenements').then((data) => {
      if (data?.success && Array.isArray(data.events)) setUpcomingEvents(data.events.slice(0, 2));
    });
  }, []);

  const handleHomeSearch = (
    keywords: string,
    location: string,
    contractType = 'Tous',
    sector = ''
  ) => {
    if (onSearchFromHome) {
      onSearchFromHome(keywords, location, contractType, sector);
    } else {
      setActiveTab('annonces-concours');
    }
  };

  return (
    <div className="pb-12">
      {/* FULL-WIDTH HERO SLIDER */}
      <HeroSlider setActiveTab={setActiveTab} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 pt-6">
        {/* QUICK JOB SEARCH BAR INTEGRATION */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mb-3 text-center sm:text-left">
            <h2 className="text-xl font-black text-slate-900 flex items-center justify-center sm:justify-start gap-2">
              <Search className="w-5 h-5 text-emerald-600" />
              Recherche Rapide d'Offres & Concours au Cameroun
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Filtrez par poste, ville, type de contrat (CDI, CDD, Stage) ou secteur d'activité
            </p>
          </div>
          <JobSearchBar
            onSearch={(kw, loc, ct, sec) => handleHomeSearch(kw, loc, ct, sec)}
          />
        </motion.div>

        {/* ANIMATED GROWTH STATISTICS SECTION */}
        <StatsSection />

        {/* INTERACTIVE RECHARTS CAMEROON SECTOR TRENDS */}
        <SectorTrendsChart
          onSelectSector={(sector) => handleHomeSearch('', '', 'Tous', sector)}
        />

        {/* BLOC POUR CANDIDATS & BLOC POUR ENTREPRISES */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Candidates Block */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-emerald-500/20 neon-emerald-ring rounded-3xl p-6 md:p-8 flex flex-col justify-between space-y-6 transition-all duration-300"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-xs">
                <Users className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">Pour les Candidats</h2>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Que vous soyez jeune diplômé, professionnel expérimenté ou à la recherche d'un stage académique, Mboko Jobs est votre alliée pour décrocher votre prochain contrat.
              </p>
              <ul className="space-y-2.5 text-xs text-slate-700 font-medium">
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
                className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs neon-emerald-btn transition hover:scale-[1.02] cursor-pointer"
              >
                Déposer mon CV
              </button>
              <button
                onClick={() => setActiveTab('conseils')}
                className="py-2.5 px-4 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-semibold hover:bg-emerald-100 transition cursor-pointer"
              >
                Découvrir les conseils
              </button>
              <button
                onClick={() => setActiveTab('services')}
                className="py-2.5 px-4 bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold hover:bg-slate-200 transition cursor-pointer"
              >
                Faire rédiger mon CV
              </button>
            </div>
          </motion.div>

          {/* Employers Block */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-emerald-500/20 neon-emerald-ring rounded-3xl p-6 md:p-8 flex flex-col justify-between space-y-6 transition-all duration-300"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-xs">
                <Building2 className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">Pour les Entreprises</h2>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                TPE, PME, ONG ou gérants sans site web : Mboko Jobs vous accompagne pour calibrer vos besoins RH, présélectionner les meilleurs profils et vous donner une visibilité digitale moderne.
              </p>
              <ul className="space-y-2.5 text-xs text-slate-700 font-medium">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Calibration précise du besoin et présélection de CV qualifiés</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Création de mini-sites vitrines dédiés avec bouton WhatsApp direct</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Organisation de job datings et événements de recrutement sur-mesure</span>
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('demandes-entreprises')}
                className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs neon-emerald-btn transition hover:scale-[1.02] cursor-pointer"
              >
                Faire une demande de recrutement
              </button>
              <button
                onClick={() => setActiveTab('visibilite')}
                className="py-2.5 px-4 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-semibold hover:bg-emerald-100 transition cursor-pointer"
              >
                Demander un mini-site PME
              </button>
            </div>
          </motion.div>
        </section>

        {/* SUCCESS STORIES TESTIMONIALS CAROUSEL */}
        <SuccessStoriesCarousel />

        {/* NOS AMBITIONS */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="bg-slate-50/75 border border-slate-200/90 rounded-3xl p-8 md:p-10 space-y-8 shadow-sm"
        >
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider font-mono">
              Notre Vision & Engagements RH
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Mboko Jobs : Votre Partenaire RH à Long Terme
            </h2>
            <p className="text-slate-600 text-xs font-normal">
              Inspiré des meilleurs standards d'intermédiation sur le marché du travail, nous nous engageons à faciliter chaque étape du recrutement.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <motion.div
              whileHover={{ y: -4 }}
              className="bg-white border border-slate-200/90 neon-emerald-ring rounded-2xl p-6 space-y-3 transition duration-300"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shadow-xs">
                <Target className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">1. Identifier vos Besoins</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Nous étudions précisément la fiche de poste, le contexte culturel de l'entreprise et les compétences techniques ou comportementales requises.
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -4 }}
              className="bg-white border border-slate-200/90 neon-emerald-ring rounded-2xl p-6 space-y-3 transition duration-300"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shadow-xs">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">2. Connaître vos Préoccupations</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Nous comprenons les défis des TPE/PME camerounaises : budget limité, besoin de réactivité, rétention des talents et procédures d'embauche.
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -4 }}
              className="bg-white border border-slate-200/90 neon-emerald-ring rounded-2xl p-6 space-y-3 transition duration-300"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shadow-xs">
                <Award className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">3. Devenir votre Partenaire RH</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Un accompagnement continu de la pré-sélection des profils jusqu'à l'intégration du candidat dans vos équipes.
              </p>
            </motion.div>
          </div>
        </motion.section>

        {/* ACCOMPAGNEMENT CARRIÈRE & RÉDACTION RH (HUMAN EXPERTISE, ZERO AI CLUTTER) */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="bg-gradient-to-br from-emerald-950 via-slate-900 to-emerald-900 border border-emerald-500/30 rounded-3xl p-6 sm:p-10 text-white shadow-2xl relative overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block text-[11px] font-mono font-extrabold uppercase tracking-wider text-emerald-300">
                Pôle Expertise & Accompagnement RH
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                Valorisez votre CV et accélérez votre embauche avec nos consultants
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed font-medium max-w-2xl">
                Nos spécialistes RH basés à Yaoundé et Douala relisent votre parcours, rédigent un CV conforme aux exigences des entreprises camerounaises et préparent vos entretiens individuels.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={() => setActiveTab('services')}
                  className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl text-xs shadow-lg shadow-emerald-500/25 transition cursor-pointer flex items-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  <span>Découvrir nos Services RH</span>
                </button>
                <button
                  onClick={() => setActiveTab('admission')}
                  className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-2"
                >
                  <span>Déposer mon CV</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={`https://wa.me/12896301143?text=${encodeURIComponent(
                    'Bonjour Mboko Jobs ! Je souhaite un accompagnement RH pour mon CV et ma recherche d’emploi.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 bg-emerald-800/80 hover:bg-emerald-700 text-emerald-100 border border-emerald-500/30 font-bold rounded-xl text-xs transition flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Conseiller WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 gap-3">
              <div className="bg-white/10 backdrop-blur-md border border-emerald-400/20 rounded-2xl p-4 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Audit & Rédaction CV Pro</h3>
                  <p className="text-xs text-emerald-100/80 mt-0.5">
                    Mise en page structurée et percutante livrée en PDF et Word sous 48h.
                  </p>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-emerald-400/20 rounded-2xl p-4 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Simulation d'Entretien</h3>
                  <p className="text-xs text-emerald-100/80 mt-0.5">
                    Préparation ciblée avec débriefing personnalisé sur vos points forts.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* FEATURED MINI-SITES SHOWCASE */}
        {featuredMiniSites.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Entreprises & Mini-Sites à la Une</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Découvrez les PME partenaires hébergées sur Mboko Jobs
                </p>
              </div>
              <button
                onClick={() => setActiveTab('visibilite')}
                className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                Voir tous les mini-sites <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredMiniSites.map((site) => (
                <motion.div
                  key={site.id}
                  whileHover={{ y: -4 }}
                  onClick={() => (onSelectMiniSite ? onSelectMiniSite(site.slug) : setActiveTab('visibilite'))}
                  className="bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl overflow-hidden hover:border-emerald-400 hover:shadow-xl hover:shadow-emerald-600/10 transition duration-300 cursor-pointer flex flex-col justify-between p-5 space-y-4 shadow-lg"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <img
                        src={resolveOptimizedImage(site.logoUrl, APP_IMAGES.logo)}
                        alt={site.companyName}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => handleImageFallback(e, APP_IMAGES.logo)}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-sm"
                      />
                      {site.isVerified && (
                        <span className="bg-emerald-50 text-emerald-800 text-[10px] font-extrabold px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Vérifiée
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base">{site.companyName}</h3>
                      <p className="text-xs text-emerald-700 font-bold">{site.domain}</p>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 font-medium">{site.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-500 font-medium">{site.location}</span>
                    <span className="text-emerald-700 font-extrabold flex items-center gap-1">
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
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white/95 backdrop-blur-xl border border-emerald-500/20 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl shadow-slate-200/40"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Événements de Recrutement à Venir</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Salons d'emploi, job datings et ateliers carrière
                </p>
              </div>
              <button
                onClick={() => setActiveTab('evenements')}
                className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                Tous les événements <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {upcomingEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between hover:bg-white hover:border-emerald-300 hover:shadow-md transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        {evt.format}
                      </span>
                      <span className="text-xs text-slate-500 font-mono font-medium">
                        {evt.date} • {evt.time}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-sm">{evt.title}</h3>
                    <p className="text-xs text-slate-600 font-medium">{evt.location}</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('evenements')}
                    className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer whitespace-nowrap"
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
