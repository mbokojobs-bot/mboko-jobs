import React from 'react';
import { APP_IMAGES, handleImageFallback } from '../lib/images';
import {
  Mail,
  MapPin,
  MessageSquare,
  Facebook,
  Video,
  Youtube,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';

interface FooterProps {
  setActiveTab: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ setActiveTab }) => {
  const handleNav = (tab: string) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-50 text-slate-700 border-t border-slate-200/80 pt-16 pb-12 relative overflow-hidden">
      {/* Subtle emerald top glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-gradient-to-r from-emerald-500/5 via-teal-500/10 to-emerald-500/5 blur-3xl rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Col 1: Brand & Baseline */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-full overflow-hidden p-0.5 bg-gradient-to-tr from-emerald-600 via-emerald-500 to-emerald-800 shadow-md shadow-emerald-500/20">
                <img
                  src={APP_IMAGES.logo}
                  alt="Mboko Jobs Logo"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => handleImageFallback(e, APP_IMAGES.logo)}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <div>
                <span className="text-xl font-black text-slate-900">
                  MBOKO <span className="text-emerald-600">JOBS</span>
                </span>
                <p className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider">
                  Emploi & Recrutement au Cameroun
                </p>
              </div>
            </div>
            <p className="text-slate-600 text-xs leading-relaxed mb-6 font-medium">
              La plateforme de référence pour l'emploi et le recrutement au Cameroun. Accompagnement RH, visibilité PME et opportunités professionnelles vérifiées.
            </p>
            <div className="flex items-center gap-3">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:text-emerald-600 hover:border-emerald-300 transition"
                aria-label="Facebook Mboko Jobs"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:text-emerald-600 hover:border-emerald-300 transition"
                aria-label="TikTok Mboko Jobs"
              >
                <Video className="w-4 h-4" />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:text-emerald-600 hover:border-emerald-300 transition"
                aria-label="YouTube Mboko Jobs"
              >
                <Youtube className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Col 2: Fast Navigation */}
          <div>
            <h3 className="text-slate-900 font-bold text-sm uppercase tracking-wider mb-4">
              Navigation Rapide
            </h3>
            <ul className="space-y-2.5 text-xs font-medium">
              <li>
                <button
                  onClick={() => handleNav('home')}
                  className="hover:text-emerald-700 transition flex items-center gap-1.5 text-slate-600 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Accueil
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('annonces-concours')}
                  className="hover:text-emerald-700 transition flex items-center gap-1.5 text-slate-600 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Offres d'Emploi & Concours
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('admission')}
                  className="hover:text-emerald-800 transition flex items-center gap-1.5 text-emerald-700 font-bold cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Admission (Dépôt de CV)
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('demandes-entreprises')}
                  className="hover:text-emerald-700 transition flex items-center gap-1.5 text-slate-600 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Demandes Recrutement / Stages
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('visibilite')}
                  className="hover:text-emerald-700 transition flex items-center gap-1.5 text-slate-600 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Visibilité (Mini-sites PME)
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Services & Career Tips */}
          <div>
            <h3 className="text-slate-900 font-bold text-sm uppercase tracking-wider mb-4">
              Services & Carrière
            </h3>
            <ul className="space-y-2.5 text-xs font-medium text-slate-600">
              <li>
                <button
                  onClick={() => handleNav('services')}
                  className="hover:text-emerald-700 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Rédaction Professionnelle de CV
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('services')}
                  className="hover:text-emerald-700 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Lettres de Motivation
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('services')}
                  className="hover:text-emerald-700 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Coaching Entretien
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('conseils')}
                  className="hover:text-emerald-700 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Articles & Conseils Pratiques
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('evenements')}
                  className="hover:text-emerald-700 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-emerald-600" /> Événements Recrutement
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Contact & Support Info */}
          <div>
            <h3 className="text-slate-900 font-bold text-sm uppercase tracking-wider mb-4">
              Contact & Support
            </h3>
            <div className="space-y-3 text-xs text-slate-600">
              <a
                href="https://wa.me/12896301143"
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-slate-200/90 shadow-sm hover:border-emerald-400 transition group"
              >
                <MessageSquare className="w-4 h-4 text-emerald-600 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900 group-hover:text-emerald-700">
                    Service Client WhatsApp
                  </div>
                  <div className="text-emerald-700 font-mono text-[11px] font-bold">
                    +1 (289) 630 1143
                  </div>
                </div>
              </a>

              <a
                href="mailto:mbokojobs@gmail.com"
                className="flex items-center gap-2.5 text-slate-600 hover:text-emerald-700 transition font-medium"
              >
                <Mail className="w-4 h-4 text-emerald-600" />
                <span>mbokojobs@gmail.com</span>
              </a>

              <div className="flex items-center gap-2.5 text-slate-600 font-medium">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>Yaoundé, Cameroun & Diaspora</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>© {new Date().getFullYear()} Mboko Jobs. Tous droits réservés. Plateforme RH sécurisée.</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <button onClick={() => handleNav('a-propos')} className="hover:text-emerald-700 cursor-pointer">
              À propos
            </button>
            <span>·</span>
            <button onClick={() => handleNav('contact')} className="hover:text-emerald-700 cursor-pointer">
              Support & FAQ
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
