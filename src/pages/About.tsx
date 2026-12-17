import React from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import {
  Target,
  CheckCircle2,
  Award,
  Briefcase,
  HeartHandshake,
  Users,
  Code,
  Server,
} from 'lucide-react';
import { motion } from 'motion/react';
import { FAQSection } from '../components/FAQSection';

import { APP_IMAGES, handleImageFallback } from '../lib/images';

interface AboutProps {
  setActiveTab: (tab: string) => void;
}

export const About: React.FC<AboutProps> = ({ setActiveTab }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="pb-12"
    >
      <PageHeroHeader
        badge="Mission & Vision Mboko Jobs Cameroun"
        title="Notre Ambition pour"
        highlightText="L'Emploi & le Recrutement"
        description="Mboko Jobs est la plateforme de référence qui connecte les candidats motivés et les entreprises du Cameroun grâce à une solution intuitive et un accompagnement de proximité."
        image={APP_IMAGES.heroOfficeTeam}
        primaryActionText="Déposer Votre CV Dès Maintenant"
        onPrimaryAction={() => setActiveTab('admission')}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 pt-6">
        {/* PORTEURS DE PROJET SECTION */}
        <div className="bg-gradient-to-br from-emerald-950 via-slate-900 to-emerald-900 border border-emerald-500/30 backdrop-blur-2xl rounded-3xl p-6 sm:p-10 space-y-8 shadow-2xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="text-center space-y-2 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-xs font-black uppercase tracking-wider shadow-sm">
              <Users className="w-3.5 h-3.5 text-emerald-300" /> Porteurs de Projet
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              L'Équipe Dirigeante & Visionnaire
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto font-medium">
              Rencontrez les ingénieurs derrière la conception et le déploiement de Mboko Jobs Cameroun.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
            {/* ROMARIC */}
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white/10 backdrop-blur-xl border border-emerald-500/30 hover:border-emerald-400/60 rounded-3xl p-6 space-y-5 shadow-2xl shadow-slate-950/40 flex flex-col items-center text-center group transition-all duration-300 relative"
            >
              <div className="relative w-40 h-40 rounded-2xl overflow-hidden border-2 border-emerald-400/80 shadow-xl shadow-emerald-500/20">
                <img
                  src={APP_IMAGES.romaricPortrait}
                  alt="Romaric - Porteur de projet"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageFallback(e, APP_IMAGES.romaricPortrait)}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <span className="absolute bottom-2 right-2 p-2 bg-emerald-600 text-white rounded-xl shadow-md">
                  <Code className="w-4 h-4" />
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-white group-hover:text-emerald-300 transition">
                  Romaric
                </h3>
                <p className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                  Porteur de Projet & Ingénieur Génie Logiciel
                </p>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed font-normal bg-slate-950/60 p-4 rounded-2xl border border-slate-700/60 text-justify">
                Ingénieur en génie logiciel et développeur d'applications web, mobile et SaaS, créateur de contenus digitaux, community manager et responsable de projets numériques.
              </p>

              <div className="pt-2 flex flex-wrap justify-center gap-1.5 text-[10px] font-extrabold">
                <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-200 rounded-lg border border-emerald-500/40">
                  Génie Logiciel
                </span>
                <span className="px-2.5 py-1 bg-teal-500/20 text-teal-200 rounded-lg border border-teal-500/40">
                  SaaS & Web/Mobile
                </span>
                <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-200 rounded-lg border border-emerald-500/40">
                  Architecture Web
                </span>
              </div>
            </motion.div>

            {/* THOMAS */}
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white/10 backdrop-blur-xl border border-emerald-500/30 hover:border-emerald-400/60 rounded-3xl p-6 space-y-5 shadow-2xl shadow-slate-950/40 flex flex-col items-center text-center group transition-all duration-300 relative"
            >
              <div className="relative w-40 h-40 rounded-2xl overflow-hidden border-2 border-emerald-500/80 shadow-xl shadow-emerald-500/20">
                <img
                  src={APP_IMAGES.thomasPortrait}
                  alt="Thomas - Porteur de projet"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageFallback(e, APP_IMAGES.thomasPortrait)}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <span className="absolute bottom-2 right-2 p-2 bg-teal-600 text-white rounded-xl shadow-md">
                  <Server className="w-4 h-4" />
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-white group-hover:text-emerald-300 transition">
                  Thomas
                </h3>
                <p className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                  Porteur de Projet & Ingénieur DevOps
                </p>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed font-normal bg-slate-950/60 p-4 rounded-2xl border border-slate-700/60 text-justify">
                Informaticien et ingénieur DevOps spécialisé en infrastructure cloud, haute disponibilité des services et sécurisation des plateformes web.
              </p>

              <div className="pt-2 flex flex-wrap justify-center gap-1.5 text-[10px] font-extrabold">
                <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-200 rounded-lg border border-emerald-500/40">
                  Ingénieur DevOps
                </span>
                <span className="px-2.5 py-1 bg-teal-500/20 text-teal-200 rounded-lg border border-teal-500/40">
                  Infrastructure Cloud
                </span>
                <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-200 rounded-lg border border-emerald-500/40">
                  Sécurité & CI/CD
                </span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* CORE ENGAGEMENTS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div
            whileHover={{ y: -4 }}
            className="bg-white border border-slate-200/90 rounded-3xl p-6 space-y-3 shadow-lg shadow-slate-200/40"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold border border-emerald-200">
              <Target className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">Identifier les Besoins</h2>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Analyser finement les fiches de postes et le contexte culturel des TPE, PME et grandes entreprises pour trouver la bonne adéquation.
            </p>
          </motion.div>

          <motion.div
            whileHover={{ y: -4 }}
            className="bg-white border border-slate-200/90 rounded-3xl p-6 space-y-3 shadow-lg shadow-slate-200/40"
          >
            <div className="w-12 h-12 rounded-2xl bg-teal-100 flex items-center justify-center text-teal-700 font-bold border border-teal-200">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">Comprendre vos Soucis RH</h2>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Soulager les gérants et responsables RH des contraintes de tri de CV en présélectionnant uniquement des candidats motivés et qualifiés.
            </p>
          </motion.div>

          <motion.div
            whileHover={{ y: -4 }}
            className="bg-white border border-slate-200/90 rounded-3xl p-6 space-y-3 shadow-lg shadow-slate-200/40"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold border border-emerald-200">
              <Award className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">Partenaire sur le Long Terme</h2>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Construire une relation de confiance durable avec les employeurs et accompagner les chercheurs d'emploi jusqu'à leur titularisation.
            </p>
          </motion.div>
        </div>

        {/* DETAILED AMBITIONS LIST */}
        <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 sm:p-10 space-y-6 shadow-xl shadow-slate-200/50">
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-emerald-600" />
            Ce que nous faisons concrètement pour vous :
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
              <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Calibrer le besoin de recrutement
              </div>
              <p className="text-slate-600 font-medium">
                Aide à la définition précise du profil, des missions et du package salarial.
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
              <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Pré-sélectionner les profils pertinents
              </div>
              <p className="text-slate-600 font-medium">
                Entretien préalable avec nos consultants pour valider compétences et savoir-être.
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
              <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Organiser des événements sur-mesure
              </div>
              <p className="text-slate-600 font-medium">
                Job datings privés, salons virtuels et forums de recrutement thématiques.
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
              <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Faciliter les démarches administratives
              </div>
              <p className="text-slate-600 font-medium">
                Rédaction de demandes officielles, contrats d'apprentissage et conventions de stage.
              </p>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
            <button
              onClick={() => setActiveTab('admission')}
              className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer"
            >
              Déposer mon CV
            </button>
            <button
              onClick={() => setActiveTab('demandes-entreprises')}
              className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-extrabold rounded-xl text-xs transition cursor-pointer"
            >
              Espace Entreprises
            </button>
          </div>
        </div>

        {/* FAQ ACCORDION SECTION */}
        <FAQSection />
      </div>
    </motion.div>
  );
};
