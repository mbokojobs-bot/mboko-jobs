import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, HelpCircle, Sparkles, CheckCircle2 } from 'lucide-react';

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category?: 'Candidat' | 'Entreprise' | 'Concours';
}

const defaultFaqs: FAQItem[] = [
  {
    id: '1',
    question: "Mboko Jobs est-il 100% gratuit pour les chercheurs d'emploi au Cameroun ?",
    answer: "Oui, l'accès à la plateforme, la consultation des offres d'emploi, des concours administratifs (MINFOPRA, ENAM, etc.) et le dépôt de votre CV via la page Admission sont totalement gratuits pour tous les candidats à Yaoundé, Douala, Garoua, Bafoussam et dans tout le pays.",
    category: 'Candidat'
  },
  {
    id: '2',
    question: "Comment mon CV est-il transmis aux recruteurs et PME locales ?",
    answer: "Lorsque vous déposez votre CV sur la page Admission, notre équipe RH effectue une pré-qualification en fonction de vos compétences. Votre profil est ensuite directement recommandé aux entreprises et gérants de PME recherchant votre profil, avec une notification immédiate par email et WhatsApp.",
    category: 'Candidat'
  },
  {
    id: '3',
    question: "Comment une PME ou une entreprise peut-elle publier un besoin de recrutement ?",
    answer: "Les entreprises peuvent remplir le formulaire 'Chercher du Personnel' en 2 minutes. Notre équipe prend contact directement pour affiner le profil recherché et soumettre une sélection de candidatures vérifiées sous 24h à 48h.",
    category: 'Entreprise'
  },
  {
    id: '4',
    question: "Comment sont vérifiés les arrêtés de concours officiels sur le site ?",
    answer: "Toutes nos annonces de concours administratifs proviennent des canaux officiels ministériels (MINFOPRA, MINEDUB, MINESEC, Défense, Sûreté Nationale). Chaque concours est contrôlé avant publication avec les dates de dépôt, la composition des dossiers et les lieux de dépôt officiels.",
    category: 'Concours'
  },
  {
    id: '5',
    question: "Puis-je contacter l'équipe Mboko Jobs directement par WhatsApp ?",
    answer: "Absolument ! Mboko Jobs met à disposition un support direct sur WhatsApp au +1 (289) 630 1143. Vous pouvez nous écrire pour suivre votre candidature ou exprimer un besoin RH urgent.",
    category: 'Candidat'
  }
];

interface FAQSectionProps {
  faqs?: FAQItem[];
  title?: string;
  subtitle?: string;
}

export const FAQSection: React.FC<FAQSectionProps> = ({
  faqs = defaultFaqs,
  title = "Foire Aux Questions (FAQ)",
  subtitle = "Toutes les réponses pour réussir vos démarches d'emploi et de recrutement avec Mboko Jobs"
}) => {
  const [openId, setOpenId] = useState<string | null>('1');

  const toggleAccordion = (id: string) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <section className="py-12 my-8 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-80 bg-gradient-to-r from-emerald-500/10 via-orange-500/10 to-emerald-500/10 blur-3xl rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Header */}
        <div className="text-center space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-50 border border-orange-200 rounded-full text-orange-800 text-xs font-extrabold shadow-xs">
            <HelpCircle className="w-3.5 h-3.5 text-orange-500" />
            <span>Support & Orientation</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-sans">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto font-medium">
            {subtitle}
          </p>
        </div>

        {/* Accordion list with Glassmorphism cards */}
        <div className="space-y-4">
          {faqs.map((faq) => {
            const isOpen = openId === faq.id;

            return (
              <motion.div
                key={faq.id}
                initial={false}
                animate={{
                  backgroundColor: isOpen ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.8)'
                }}
                className={`rounded-2xl border transition-all duration-300 backdrop-blur-xl shadow-lg overflow-hidden ${
                  isOpen
                    ? 'border-emerald-500/40 shadow-emerald-900/5 ring-1 ring-emerald-500/20'
                    : 'border-slate-200/90 hover:border-orange-400/40 shadow-slate-900/5'
                }`}
              >
                <button
                  onClick={() => toggleAccordion(faq.id)}
                  className="w-full flex items-center justify-between p-5 text-left transition cursor-pointer select-none"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-3 pr-4">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-extrabold text-xs transition ${
                        isOpen
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      Q
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 font-sans">
                        {faq.question}
                      </h3>
                      {faq.category && (
                        <span
                          className={`inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                            faq.category === 'Candidat'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : faq.category === 'Entreprise'
                              ? 'bg-orange-50 text-orange-700 border border-orange-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {faq.category}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: 'easeInOut' }}
                    >
                      <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100/80 font-medium">
                        <div className="flex items-start gap-2.5 bg-emerald-50/50 p-3 rounded-xl border border-emerald-100/80">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <p>{faq.answer}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
