import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Phone,
  MessageSquare,
  CheckCircle2,
  ArrowLeft,
  Briefcase,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CompanyMiniSite } from '../types';
import { safeFetchJson } from '../lib/api';
import { useSEO } from '../hooks/useSEO';
import fallbackLogoImg from '../assets/images/mboko_jobs_logo_1785221201633.jpg';
import fallbackOfficeImg from '../assets/images/cameroon_office_team_1797261938820.jpg';

interface MiniSiteDetailProps {
  slug: string;
  onBack: () => void;
  setActiveTab: (tab: string) => void;
}

export const MiniSiteDetail: React.FC<MiniSiteDetailProps> = ({ slug, onBack, setActiveTab }) => {
  const [site, setSite] = useState<CompanyMiniSite | null>(null);
  const [loading, setLoading] = useState(true);

  useSEO(
    `mini-site-${slug}`,
    site
      ? {
          title: `${site.companyName} | Mini-Site Vitrine & Recrutement Mboko Jobs`,
          description:
            site.description ||
            `Découvrez ${site.companyName}, entreprise certifiée basée à ${site.location} au Cameroun.`,
          ogImage: site.logoUrl || fallbackOfficeImg,
          canonicalUrl: window.location.href,
        }
      : undefined
  );

  useEffect(() => {
    safeFetchJson(`/api/visibilite/${slug}`)
      .then((data) => {
        if (data?.success) setSite(data.miniSite);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-500 space-y-3">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs font-mono font-medium">Chargement de la vitrine PME Mboko Jobs...</p>
      </div>
    );
  }

  if (!site) {
    return (
      <div className="py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Mini-site introuvable</h2>
        <p className="text-xs text-slate-500">Ce mini-site n'existe pas ou a été déplacé.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
        >
          Retour à la liste
        </button>
      </div>
    );
  }

  const cleanWhatsApp = site.whatsApp.replace(/[^0-9]/g, '');

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8 pb-12"
    >
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs border border-slate-200 transition cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 text-emerald-600" />
        <span>Retour au Répertoire Visibilité</span>
      </button>

      <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl shadow-slate-200/50 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-3xl rounded-full pointer-events-none"></div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border-b border-slate-100 pb-6">
          <div className="flex items-center gap-4">
            <img
              src={site.logoUrl || fallbackLogoImg}
              alt={site.companyName}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = fallbackLogoImg;
              }}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-200 shadow-md"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{site.companyName}</h1>
                {site.isVerified && (
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Certifiée PME
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-emerald-700">{site.domain}</p>
              <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                <span>{site.location}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 w-full sm:w-auto">
            <a
              href={`https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(
                `Bonjour ${site.companyName} ! Je vous recontacte depuis votre vitrine Mboko Jobs.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-4 h-4 text-white" />
              <span>WhatsApp Direct</span>
            </a>

            <a
              href={`tel:${site.phone}`}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4 text-emerald-600" />
              <span>Appeler</span>
            </a>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
            À Propos de l'Entreprise
          </h2>
          <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-line font-normal">
            {site.description}
          </p>
        </div>

        {site.photos && site.photos.length > 0 && (
          <div className="space-y-3 pt-2">
            <h2 className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-600"></span>
              Galerie & Locaux
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {site.photos.map((photo, i) => (
                <img
                  key={i}
                  src={photo || fallbackOfficeImg}
                  alt={`Photo ${i + 1} - ${site.companyName}`}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = fallbackOfficeImg;
                  }}
                  className="w-full h-48 object-cover rounded-2xl border border-slate-200 shadow-sm"
                />
              ))}
            </div>
          </div>
        )}

        <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-700 font-medium">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Téléphone</span>
            <span className="font-mono text-slate-900 font-bold">{site.phone}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Email</span>
            <span className="text-slate-900 font-bold">{site.email}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Hébergement</span>
            <span className="text-emerald-700 font-mono font-bold">
              mbokojobs.com/entreprise/{site.slug}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl shadow-slate-200/50">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-emerald-600" />
            Offres d'Emploi & Stages chez {site.companyName}
          </h2>
          <span className="text-xs text-emerald-700 font-mono font-bold">Partenaire Recrutement</span>
        </div>

        {site.openPositions && site.openPositions.length > 0 ? (
          <div className="space-y-4">
            {site.openPositions.map((pos, idx) => (
              <div
                key={idx}
                className="p-4 bg-slate-50/80 border border-slate-200 rounded-2xl space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-slate-900 text-base">{pos.title}</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
                    {pos.type}
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-medium">{pos.description}</p>
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => setActiveTab('admission')}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer"
                  >
                    Postuler à cette offre
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 text-center text-slate-500 space-y-2">
            <p className="text-xs font-medium">
              Aucune offre spécifique affichée pour le moment chez {site.companyName}.
            </p>
            <p className="text-xs text-emerald-700 font-bold">
              Vous pouvez néanmoins déposer votre CV spontané via l'onglet <strong>Admission</strong>.
            </p>
            <button
              onClick={() => setActiveTab('admission')}
              className="mt-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer"
            >
              Déposer une candidature spontanée
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};
