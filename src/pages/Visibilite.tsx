import React, { useState, useEffect } from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import {
  CheckCircle2,
  Building2,
  Phone,
  MessageSquare,
  MapPin,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CompanyMiniSite } from '../types';
import { safeFetchJson } from '../lib/api';
import { collection, addDoc, onSnapshot, query, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import doualaMeetingImg from '../assets/images/douala_pme_meeting_1797261940103.jpg';
import fallbackLogoImg from '../assets/images/mboko_jobs_logo_1785221201633.jpg';

interface VisibiliteProps {
  onSelectMiniSite: (slug: string) => void;
}

export const Visibilite: React.FC<VisibiliteProps> = ({ onSelectMiniSite }) => {
  const [miniSites, setMiniSites] = useState<CompanyMiniSite[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    companyName: '',
    domain: '',
    description: '',
    phone: '',
    whatsApp: '',
    email: '',
    location: 'Yaoundé, Cameroun',
    logoUrl: '',
    photoUrl: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState<{
    message: string;
    whatsAppUrl: string;
    miniSite: CompanyMiniSite;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchMiniSites();

    try {
      const miniSitesQuery = query(collection(db, 'companyMiniSites'), limit(50));
      const unsubscribe = onSnapshot(
        miniSitesQuery,
        (snapshot) => {
          const firestoreSites: CompanyMiniSite[] = snapshot.docs.map((doc) => {
            const d = doc.data();
            return {
              id: doc.id,
              slug: d.slug || doc.id,
              companyName: d.companyName || '',
              domain: d.domain || 'Services',
              location: d.location || 'Douala / Yaoundé',
              description: d.description || '',
              phone: d.phone || '',
              whatsApp: d.whatsApp || d.phone || '',
              email: d.email || '',
              logoUrl: d.logoUrl || '',
              photos: Array.isArray(d.photos) ? d.photos : [],
              isVerified: true,
              createdAt: d.createdAt || new Date().toISOString(),
            };
          });

          if (firestoreSites.length > 0) {
            setMiniSites((prev) => {
              const combined = [...firestoreSites];
              prev.forEach((existing) => {
                if (
                  !combined.some(
                    (s) =>
                      s.slug === existing.slug ||
                      s.companyName.toLowerCase() === existing.companyName.toLowerCase()
                  )
                ) {
                  combined.push(existing);
                }
              });
              return combined;
            });
          }
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'companyMiniSites');
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.warn('Real-time listener fallback:', err);
    }
  }, []);

  const fetchMiniSites = () => {
    safeFetchJson('/api/visibilite').then((data) => {
      if (data?.success && Array.isArray(data.miniSites)) {
        setMiniSites((prev) => {
          const map = new Map<string, CompanyMiniSite>();
          data.miniSites.forEach((s: CompanyMiniSite) => map.set(s.slug, s));
          prev.forEach((s) => map.set(s.slug, s));
          return Array.from(map.values());
        });
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.companyName || !formData.domain || !formData.phone || !formData.email) {
      setErrorMessage('Veuillez remplir les informations obligatoires de votre entreprise.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    const generatedSlug =
      formData.companyName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') +
      '-' +
      Math.floor(Math.random() * 1000);

    const newMiniSiteData = {
      slug: generatedSlug,
      companyName: formData.companyName,
      domain: formData.domain,
      location: formData.location || 'Cameroun',
      description: formData.description || '',
      phone: formData.phone,
      whatsApp: formData.whatsApp || formData.phone,
      email: formData.email,
      logoUrl: formData.logoUrl || '',
      photos: formData.photoUrl ? [formData.photoUrl] : [],
      isVerified: true,
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await fetch('/api/visibilite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          slug: generatedSlug,
          photos: formData.photoUrl ? [formData.photoUrl] : [],
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setErrorMessage(data?.message || 'Erreur lors de la création du mini-site côté serveur.');
        return;
      }

      try {
        await addDoc(collection(db, 'companyMiniSites'), newMiniSiteData);
      } catch (fsErr) {
        console.warn('Firestore companyMiniSites warning:', fsErr);
      }

      setSuccessResult({
        message: data.message,
        whatsAppUrl: data.whatsAppUrl,
        miniSite: data.miniSite || { id: generatedSlug, ...newMiniSiteData },
      });
      fetchMiniSites();
    } catch (err) {
      console.error(err);
      setErrorMessage('Erreur réseau lors de la création du mini-site. Veuillez réessayer.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="pb-12"
    >
      <PageHeroHeader
        badge="Service Visibilité Digitale PME Cameroun"
        title="Mini-Sites Vitrines pour"
        highlightText="PME & Entreprises Locales"
        description="Donnez une présence web professionnelle à votre entreprise sans frais exorbitants. Générez votre page vitrine sécurisée avec présentation, offres de recrutement et contact direct WhatsApp."
        image={doualaMeetingImg}
        primaryActionText={showForm ? 'Masquer le Formulaire' : 'Créer Mon Mini-Site Vitrine'}
        onPrimaryAction={() => setShowForm(!showForm)}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-6">
        {successResult && (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-emerald-50 border-2 border-emerald-500 rounded-3xl p-8 space-y-6 text-center shadow-xl shadow-emerald-500/10"
          >
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-300">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-900">Mini-Site Créé avec Succès !</h2>
              <p className="text-emerald-800 text-sm font-bold">{successResult.message}</p>
              <p className="text-xs text-slate-500 font-mono">
                Adresse générée : /entreprise/{successResult.miniSite.slug}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onSelectMiniSite(successResult.miniSite.slug)}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer"
              >
                Voir ma Page Vitrine
              </button>

              <a
                href={successResult.whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold border border-slate-200 rounded-xl text-xs transition flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                Valider avec le Support WhatsApp
              </a>
            </div>
          </motion.div>
        )}

        {showForm && !successResult && (
          <motion.form
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleSubmit}
            className="bg-white/95 backdrop-blur-md border border-emerald-500/20 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl shadow-slate-200/50"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-600" />
                Formulaire de Demande de Mini-Site Vitrine
              </h3>
              <span className="text-xs text-emerald-700 font-mono font-bold">
                Hébergement Mboko Jobs
              </span>
            </div>

            {errorMessage && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nom de l'Entreprise <span className="text-emerald-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  placeholder="Ex: Kumba Tech Solutions"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Domaine d'activité / Secteur <span className="text-emerald-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.domain}
                  onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                  placeholder="Ex: Services Informatiques & Digital"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Téléphone d'appel <span className="text-emerald-600">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Ex: +237 6 99 00 11 22"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  WhatsApp professionnel
                </label>
                <input
                  type="tel"
                  value={formData.whatsApp}
                  onChange={(e) => setFormData({ ...formData, whatsApp: e.target.value })}
                  placeholder="Ex: +237699001122"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Email de contact <span className="text-emerald-600">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Ex: contact@kumbatech.cm"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Ville / Quartier
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="Ex: Bastos, Yaoundé - Cameroun"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Lien de votre Logo (Optionnel - URL image)
                </label>
                <input
                  type="url"
                  value={formData.logoUrl}
                  onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                  placeholder="Ex: https://votre-entreprise.cm/logo.png"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Description de vos services & activités
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Présentez brièvement vos produits, services et ce qui vous démarque..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                ></textarea>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Génération du mini-site...' : 'Générer Mon Mini-Site'}
              </button>
            </div>
          </motion.form>
        )}

        <div className="space-y-6">
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-emerald-600" />
            Répertoire des Entreprises & Mini-Sites Certifiés
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {miniSites.map((site, idx) => (
              <motion.div
                key={site.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.2) }}
                whileHover={{ y: -4 }}
                className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 flex flex-col justify-between space-y-4 hover:border-emerald-400 transition shadow-xl shadow-slate-200/50 group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <img
                      src={site.logoUrl || fallbackLogoImg}
                      alt={site.companyName}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = fallbackLogoImg;
                      }}
                      className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-sm"
                    />
                    {site.isVerified && (
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Certifiée PME
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-emerald-700 transition">
                      {site.companyName}
                    </h3>
                    <p className="text-xs text-emerald-700 font-bold">{site.domain}</p>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed font-normal">
                    {site.description}
                  </p>

                  <div className="space-y-1 text-[11px] text-slate-500 font-medium">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{site.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-teal-600" />
                      <span>{site.phone}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  {site.openPositions && site.openPositions.length > 0 ? (
                    <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-200">
                      {site.openPositions.length} poste(s) ouvert(s)
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 font-mono">Vitrine certifiée</span>
                  )}

                  <button
                    onClick={() => onSelectMiniSite(site.slug)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-xs shadow-md shadow-emerald-600/20 transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>Voir la vitrine</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
