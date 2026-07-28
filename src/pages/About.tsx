import React from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import { 
  Info, 
  Target, 
  CheckCircle2, 
  Award, 
  Sparkles, 
  HeartHandshake
} from 'lucide-react';
import { motion } from 'motion/react';
import { FAQSection } from '../components/FAQSection';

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
        description="Mboko Jobs est la passerelle de confiance qui connecte les candidats motivés et les entreprises du Cameroun grâce à une plateforme intuitive et un accompagnement de proximité."
        image="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1600&auto=format&fit=crop&q=80"
        primaryActionText="Déposer Votre CV Dès Maintenant"
        onPrimaryAction={() => setActiveTab('admission')}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 pt-4">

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
          <Sparkles className="w-6 h-6 text-orange-500" />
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

