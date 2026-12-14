import React from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import { 
  Info, 
  Target, 
  CheckCircle2, 
  Award, 
  Briefcase, 
  HeartHandshake,
  Users,
  Code,
  Server
} from 'lucide-react';
import { motion } from 'motion/react';
import { FAQSection } from '../components/FAQSection';

import romaricImg from '../assets/images/romaric_portrait_1785319242446.jpg';
import thomasImg from '../assets/images/thomas_portrait_1785319258090.jpg';

interface AboutProps {
  setActiveTab: (tab: string) => void;
}

export const About: React.FC<AboutProps> = ({ setActiveTab }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="pb-12"
    >
      
      {/* Header Banner - FULL WIDTH */}
      <PageHeroHeader
        badge="Mission & Vision Mboko Jobs Cameroun"
        title="Notre Ambition pour"
        highlightText="L'Emploi & le Recrutement"
        description="Mboko Jobs est la plateforme de référence qui connecte les candidats motivés et les entreprises du Cameroun grâce à une solution intuitive et un accompagnement de proximité."
        image="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1600&auto=format&fit=crop&q=80"
        primaryActionText="Déposer Votre CV Dès Maintenant"
        onPrimaryAction={() => setActiveTab('admission')}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 pt-4">

      {/* PORTEURS DE PROJET (PROJECT FOUNDERS) SECTION */}
      <div className="bg-gradient-to-br from-emerald-950/90 via-slate-900 to-emerald-900/90 border border-emerald-500/30 backdrop-blur-2xl rounded-3xl p-6 sm:p-10 space-y-8 shadow-2xl text-white relative overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="text-center space-y-2 relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-orange-500/20 to-emerald-500/20 text-orange-400 border border-orange-500/30 rounded-full text-xs font-black uppercase tracking-wider shadow-sm">
            <Users className="w-3.5 h-3.5 text-emerald-400" /> Porteurs de Projet
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            L'Équipe Dirigeante & Visionnaire
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto font-medium">
            Rencontrez les ingénieurs et passionnés de technologie derrière la conception et le déploiement de Mboko Jobs Cameroun.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
          {/* ROMARIC */}
          <motion.div 
            whileHover={{ y: -6 }}
            className="bg-white/10 backdrop-blur-xl border border-orange-500/30 hover:border-orange-500/60 rounded-3xl p-6 space-y-5 shadow-2xl shadow-slate-950/40 flex flex-col items-center text-center group transition-all duration-300 relative"
          >
            <div className="relative w-40 h-40 rounded-2xl overflow-hidden border-2 border-orange-500/80 shadow-xl shadow-orange-500/25">
              <img 
                src={romaricImg} 
                alt="Romaric - Porteur de projet" 
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <span className="absolute bottom-2 right-2 p-2 bg-orange-500 text-white rounded-xl shadow-md">
                <Code className="w-4 h-4" />
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-white group-hover:text-orange-400 transition">Romaric</h3>
              <p className="text-xs font-bold text-orange-400 uppercase tracking-wider">
                Porteur de Projet & Ingénieur Génie Logiciel
              </p>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed font-normal bg-slate-950/60 p-4 rounded-2xl border border-slate-700/60 text-justify">
              Informaticien plein et ingénieur genie logiciel et developpeurs web, mobile et Saas, youtubeur, Community manager, manager et consultant en ia, realisateur de films ia
            </p>

            <div className="pt-2 flex flex-wrap justify-center gap-1.5 text-[10px] font-extrabold">
              <span className="px-2.5 py-1 bg-orange-500/20 text-orange-300 rounded-lg border border-orange-500/40">Génie Logiciel</span>
              <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 rounded-lg border border-emerald-500/40">SaaS & Web/Mobile</span>
              <span className="px-2.5 py-1 bg-orange-500/20 text-orange-300 rounded-lg border border-orange-500/40">Consultant IA</span>
            </div>
          </motion.div>

          {/* THOMAS */}
          <motion.div 
            whileHover={{ y: -6 }}
            className="bg-white/10 backdrop-blur-xl border border-emerald-500/30 hover:border-emerald-500/60 rounded-3xl p-6 space-y-5 shadow-2xl shadow-slate-950/40 flex flex-col items-center text-center group transition-all duration-300 relative"
          >
            <div className="relative w-40 h-40 rounded-2xl overflow-hidden border-2 border-emerald-500/80 shadow-xl shadow-emerald-500/25">
              <img 
                src={thomasImg} 
                alt="Thomas - Porteur de projet" 
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <span className="absolute bottom-2 right-2 p-2 bg-emerald-500 text-white rounded-xl shadow-md">
                <Server className="w-4 h-4" />
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-white group-hover:text-emerald-400 transition">Thomas</h3>
              <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Porteur de Projet & Ingénieur DevOps
              </p>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed font-normal bg-slate-950/60 p-4 rounded-2xl border border-slate-700/60 text-justify">
              Informaticien plein et ingénieur devops
            </p>

            <div className="pt-2 flex flex-wrap justify-center gap-1.5 text-[10px] font-extrabold">
              <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 rounded-lg border border-emerald-500/40">Ingénieur DevOps</span>
              <span className="px-2.5 py-1 bg-orange-500/20 text-orange-300 rounded-lg border border-orange-500/40">Infrastructure Cloud</span>
              <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 rounded-lg border border-emerald-500/40">Sécurité & CI/CD</span>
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
          <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center text-orange-600 font-bold border border-orange-200">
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
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold border border-emerald-200">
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
          <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center text-orange-600 font-bold border border-orange-200">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">Partenaire sur le Long Terme</h2>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Construire une relation de confiance durable avec les employeurs et accompagner les chercheurs d'emploi jusqu'à leur titularisation.
          </p>
        </motion.div>
      </div>

      {/* DETAILED AMBITIONS LIST */}
      <div className="bg-white/90 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 sm:p-10 space-y-6 shadow-xl shadow-slate-200/50">
        <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <Briefcase className="w-6 h-6 text-orange-500" />
          Ce que nous faisons concrètement pour vous :
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
            <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Calibrer le besoin de recrutement
            </div>
            <p className="text-slate-600 font-medium">Aide à la définition précise du profil, des missions et du package salarial.</p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
            <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Pré-sélectionner les profils pertinents
            </div>
            <p className="text-slate-600 font-medium">Entretien préalable avec nos consultants pour valider compétences et savoir-être.</p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
            <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Organiser des événements sur-mesure
            </div>
            <p className="text-slate-600 font-medium">Job datings privés, salons virtuels et forums de recrutement thématiques.</p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
            <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Faciliter les démarches administratives
            </div>
            <p className="text-slate-600 font-medium">Rédaction de demandes officielles, contrats d'apprentissage et conventions de stage.</p>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
          <button
            onClick={() => setActiveTab('admission')}
            className="px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-orange-500/20 transition cursor-pointer"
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

