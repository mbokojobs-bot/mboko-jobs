import React, { useState } from 'react';
import { Briefcase, Send, UserCheck, CheckCircle, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

export const AiCareerAssistant: React.FC = () => {
  const [query, setQuery] = useState('');
  const [profile, setProfile] = useState('');
  const [loading, setLoading] = useState(false);
  const [responseAdvice, setResponseAdvice] = useState<string | null>(null);

  const defaultPrompts = [
    "Comment structurer mon CV pour un poste de comptable à Douala ?",
    "Quelles sont les questions pièges en entretien au Cameroun ?",
    "Comment faire pour qu'une entreprise consulte mon CV en priorité ?",
    "Rédige-moi une phrase d'accroche percutante pour ma candidature"
  ];

  const handleAsk = async (promptToUse?: string) => {
    const activeQuery = promptToUse || query;
    if (!activeQuery.trim()) return;

    setLoading(true);
    setResponseAdvice(null);

    try {
      const res = await fetch('/api/ai/career-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userQuery: activeQuery,
          candidateProfile: profile || 'Chercheur d\'emploi au Cameroun'
        })
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success && data.advice) {
        setResponseAdvice(data.advice);
      } else {
        setResponseAdvice(data?.message || 'Service momentanément indisponible. Veuillez réessayer dans quelques instants ou contacter nos conseillers RH.');
      }
    } catch (err) {
      console.error(err);
      setResponseAdvice('Erreur de connexion au serveur. Veuillez vérifier votre connexion et réessayer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className="bg-gradient-to-br from-white via-orange-50/20 to-emerald-50/20 border border-slate-200/90 rounded-3xl p-6 md:p-8 shadow-xl shadow-orange-500/5 relative overflow-hidden backdrop-blur-xl"
    >
      
      {/* Glow background accent */}
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-orange-500/10 blur-3xl rounded-full pointer-events-none"></div>
      <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-emerald-500/10 blur-3xl rounded-full pointer-events-none"></div>

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 border-b border-slate-200/80 pb-6 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-emerald-600 p-0.5 shadow-md shadow-orange-500/20">
            <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-slate-900">Conseiller RH Mboko Carrière</h3>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                <Briefcase className="w-3 h-3 text-emerald-600" /> Expert Carrière Cameroun
              </span>
            </div>
            <p className="text-xs text-slate-600 font-medium">
              Posez vos questions professionnelles, demandez une accroche de CV ou des conseils d'entretien pour le marché de l'emploi camerounais.
            </p>
          </div>
        </div>
      </div>

      {/* Suggested Prompts Pill */}
      <div className="mb-5 relative z-10">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
          Suggestions rapides de questions :
        </span>
        <div className="flex flex-wrap gap-2">
          {defaultPrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQuery(p);
                handleAsk(p);
              }}
              className="text-xs bg-white hover:bg-orange-50 text-slate-700 hover:text-orange-600 border border-slate-200/90 shadow-sm px-3 py-1.5 rounded-xl transition text-left cursor-pointer font-medium"
            >
              « {p} »
            </button>
          ))}
        </div>
      </div>

      {/* Input area */}
      <div className="space-y-3 mb-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="text-xs text-emerald-700 font-bold mb-1 block">Votre question ou besoin RH :</label>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
              placeholder="Ex: Comment argumenter mon prétendu manque d'expérience ?"
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition shadow-sm"
            />
          </div>
          <div>
            <label className="text-xs text-emerald-700 font-bold mb-1 block">Votre métier / ville (optionnel) :</label>
            <input
              type="text"
              value={profile}
              onChange={(e) => setProfile(e.target.value)}
              placeholder="Ex: Comptable à Douala"
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition shadow-sm"
            />
          </div>
        </div>

        <button
          onClick={() => handleAsk()}
          disabled={loading || !query.trim()}
          className="w-full py-3.5 bg-gradient-to-r from-orange-500 via-orange-600 to-emerald-600 hover:from-orange-600 hover:to-emerald-700 text-white font-extrabold rounded-xl text-sm transition shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-white" />
              <span>Formulation des conseils en cours...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Recevoir mes conseils personnalisés</span>
            </>
          )}
        </button>
      </div>

      {/* Advice Output Display */}
      {responseAdvice && (
        <div className="bg-white border border-emerald-200/90 rounded-2xl p-5 md:p-6 text-slate-800 shadow-lg shadow-emerald-500/5 animate-in fade-in duration-300 relative z-10">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>Recommandation de l'Expert RH Mboko Jobs</span>
            </div>
            <button
              onClick={() => setResponseAdvice(null)}
              className="text-xs text-slate-400 hover:text-slate-700 font-medium"
            >
              Fermer
            </button>
          </div>

          <div className="prose prose-slate text-sm leading-relaxed whitespace-pre-wrap font-normal text-slate-700">
            {responseAdvice}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-slate-500 font-medium">Prêt à passer à l'action ?</span>
            <div className="flex gap-2">
              <a 
                href="https://wa.me/12896301143" 
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-bold hover:from-orange-600 hover:to-orange-700 transition shadow-md shadow-orange-500/20"
              >
                Contacter un conseiller
              </a>
            </div>
          </div>
        </div>
      )}

    </motion.div>
  );
};

