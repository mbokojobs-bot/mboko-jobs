import React, { useState } from 'react';
import { X, Server, Database, Cloud, Terminal, CheckCircle2, Copy, Check } from 'lucide-react';

interface DeploymentGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeploymentGuideModal: React.FC<DeploymentGuideModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyCode = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const vercelJson = `{
  "version": 2,
  "builds": [
    { "src": "server.ts", "use": "@vercel/node" },
    { "src": "package.json", "use": "@vercel/static-build", "config": { "distDir": "dist" } }
  ],
  "routes": [
    { "src": "/api/(.*)", "dest": "server.ts" },
    { "src": "/(.*)", "dest": "/$1" }
  ]
}`;

  const envVars = `# Environment Variables for Vercel / Railway / Cloud Run
DATABASE_URL=postgres://user:password@host:5432/mbokojobs
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
NODE_ENV=production
PORT=3000
MBOKO_WHATSAPP_NUMBER=12896301143
MBOKO_ADMIN_EMAIL=mbokojobs@gmail.com`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-[#0B1D15] border border-emerald-500/40 rounded-3xl max-w-3xl w-full p-6 md:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto my-8">
        
        <div className="flex items-center justify-between pb-4 border-b border-emerald-900/60 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-[#00FF66]">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Guide de Déploiement - Mboko Jobs</h3>
              <p className="text-xs text-emerald-400 font-mono">Architecture Vercel, Railway, Cloud Run & PostgreSQL</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-emerald-950"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6 text-slate-300 text-xs leading-relaxed">
          
          {/* Step 1: Environment Setup */}
          <div className="bg-[#07130D] p-4 rounded-2xl border border-emerald-500/20">
            <h4 className="font-bold text-white text-sm mb-2 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#00FF66]" />
              1. Variables d'Environnement (.env)
            </h4>
            <p className="mb-3 text-slate-400">
              Configurez les variables suivantes dans le panneau de votre hébergeur (Vercel / Railway / Cloud Run) :
            </p>
            <div className="relative bg-slate-950 p-3 rounded-xl font-mono text-[11px] text-emerald-300 overflow-x-auto">
              <pre>{envVars}</pre>
              <button
                onClick={() => copyCode(envVars, 'env')}
                className="absolute top-2 right-2 p-1.5 bg-emerald-900/80 hover:bg-emerald-800 rounded text-emerald-200 transition"
              >
                {copied === 'env' ? <Check className="w-3.5 h-3.5 text-[#00FF66]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Step 2: Database Setup */}
          <div className="bg-[#07130D] p-4 rounded-2xl border border-emerald-500/20">
            <h4 className="font-bold text-white text-sm mb-2 flex items-center gap-2">
              <Database className="w-4 h-4 text-[#00FF66]" />
              2. Base de Données PostgreSQL
            </h4>
            <p className="mb-2 text-slate-400">
              Le fichier SQL de structure complète est disponible dans votre projet sous <code className="text-[#00FF66]">/src/db/schema.sql</code>.
            </p>
            <ul className="space-y-1.5 text-slate-300 pl-4 list-disc">
              <li>Créez une base PostgreSQL sur <strong>Supabase</strong>, <strong>Railway</strong> ou <strong>Neon Postgres</strong>.</li>
              <li>Exécutez le script <code className="text-emerald-300">schema.sql</code> pour générer les tables (<code className="text-emerald-300">candidates</code>, <code className="text-emerald-300">applications</code>, <code className="text-emerald-300">employer_requests</code>, <code className="text-emerald-300">mini_sites</code>, etc.).</li>
            </ul>
          </div>

          {/* Step 3: Vercel / Railway Deploy */}
          <div className="bg-[#07130D] p-4 rounded-2xl border border-emerald-500/20">
            <h4 className="font-bold text-white text-sm mb-2 flex items-center gap-2">
              <Server className="w-4 h-4 text-[#00FF66]" />
              3. Déploiement sur Vercel ou Railway
            </h4>
            <div className="space-y-3">
              <div>
                <span className="font-bold text-emerald-400">Option A : Railway (Recommandé pour Express + Vite fullstack)</span>
                <p className="text-slate-400 mt-1">
                  Railway détecte automatiquement <code className="text-emerald-300">package.json</code> avec le script <code className="text-emerald-300">npm run build</code> et <code className="text-emerald-300">npm start</code> (qui exécute <code className="text-emerald-300">node dist/server.cjs</code>).
                </p>
              </div>

              <div>
                <span className="font-bold text-emerald-400">Option B : Vercel</span>
                <p className="text-slate-400 mt-1">
                  Pour Vercel, ajoutez un fichier <code className="text-emerald-300">vercel.json</code> à la racine :
                </p>
                <div className="relative bg-slate-950 p-3 rounded-xl font-mono text-[11px] text-emerald-300 overflow-x-auto mt-2">
                  <pre>{vercelJson}</pre>
                  <button
                    onClick={() => copyCode(vercelJson, 'vercel')}
                    className="absolute top-2 right-2 p-1.5 bg-emerald-900/80 hover:bg-emerald-800 rounded text-emerald-200 transition"
                  >
                    {copied === 'vercel' ? <Check className="w-3.5 h-3.5 text-[#00FF66]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-emerald-400 font-medium">
            <CheckCircle2 className="w-4 h-4 text-[#00FF66]" />
            <span>Votre site Mboko Jobs est prêt pour la production !</span>
          </div>

        </div>

        <div className="mt-6 pt-4 border-t border-emerald-900/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-[#00FF66] text-slate-950 font-bold rounded-xl text-xs hover:bg-emerald-400 transition"
          >
            Fermer le guide
          </button>
        </div>

      </div>
    </div>
  );
};
