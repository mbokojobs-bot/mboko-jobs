import React, { useState, useEffect } from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import { 
  Globe, 
  PlusCircle, 
  CheckCircle2, 
  Building2, 
  Phone, 
  MessageSquare, 
  MapPin, 
  ArrowRight, 
  AlertCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { CompanyMiniSite } from '../types';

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
    photoUrl: ''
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
  }, []);

  const fetchMiniSites = () => {
    fetch('/api/visibilite')
      .then(res => res.json())
      .then(data => {
        if (data.success) setMiniSites(data.miniSites);
      })
      .catch(console.error);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.companyName || !formData.domain || !formData.phone || !formData.email) {
      setErrorMessage('Veuillez remplir les informations obligatoires de votre entreprise.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/visibilite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          photos: formData.photoUrl ? [formData.photoUrl] : []
        })
      });

      const data = await res.json();
      if (data.success) {
        setSuccessResult({
          message: data.message,
          whatsAppUrl: data.whatsAppUrl,
          miniSite: data.miniSite
        });
        fetchMiniSites();
      } else {
        setErrorMessage(data.message || 'Erreur lors de la création du mini-site.');
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('Impossible de soumettre la création pour le moment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="pb-12"
    >
      
      {/* Header Banner - FULL WIDTH */}
      <PageHeroHeader
        badge="Service Visibilité Digitale PME Cameroun"
        title="Mini-Sites Vitrines pour"
        highlightText="PME & Entreprises Locales"
        description="Donnez une présence web professionnelle à votre entreprise sans frais exorbitants. Générez votre page vitrine sécurisée avec présentation, offres de recrutement et contact direct WhatsApp."
        image="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=1600&auto=format&fit=crop&q=80"
        primaryActionText={showForm ? 'Masquer le Formulaire' : 'Créer Mon Mini-Site Vitrine'}
        onPrimaryAction={() => setShowForm(!showForm)}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-4">

      {/* SUCCESS CREATION MODAL / FEEDBACK */}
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
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-orange-500/20 transition"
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

      {/* MINI-SITE CREATION FORM */}
      {showForm && !successResult && (
        <motion.form 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit} 
          className="bg-white/90 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl shadow-slate-200/50"
        >
          
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-orange-500" />
              Formulaire de Demande de Mini-Site Vitrine
            </h3>
            <span className="text-xs text-emerald-700 font-mono font-bold">Hébergement Mboko Jobs</span>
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
                Nom de l'Entreprise <span className="text-orange-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.companyName}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                placeholder="Ex: Kumba Tech Solutions"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Domaine d'activité / Secteur <span className="text-orange-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.domain}
                onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                placeholder="Ex: Services Informatiques & Digital"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Téléphone d'appel <span className="text-orange-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Ex: +237 6 99 00 11 22"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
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
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Email de contact <span className="text-orange-500">*</span>
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Ex: contact@kumbatech.cm"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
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
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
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
                placeholder="Ex: https://images.unsplash.com/..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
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
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
              ></textarea>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-orange-500/20 transition cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Génération du mini-site...' : 'Générer Mon Mini-Site'}
            </button>
          </div>
        </motion.form>
      )}

      {/* MINI-SITES GRID DISPLAY */}
      <div className="space-y-6">
        <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Building2 className="w-6 h-6 text-orange-500" />
          Répertoire des Entreprises & Mini-Sites Certifiés
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {miniSites.map((site) => (
            <div 
              key={site.id} 
              className="bg-white/90 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 flex flex-col justify-between space-y-4 hover:border-orange-400 transition shadow-xl shadow-slate-200/50 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <img 
                    src={site.logoUrl} 
                    alt={site.companyName} 
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-sm"
                  />
                  {site.isVerified && (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Certifiée PME
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-orange-600 transition">{site.companyName}</h3>
                  <p className="text-xs text-orange-600 font-bold">{site.domain}</p>
                </div>

                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed font-normal">
                  {site.description}
                </p>

                <div className="space-y-1 text-[11px] text-slate-500 font-medium">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-orange-500" />
                    <span>{site.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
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
                  className="px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-orange-500/20 transition flex items-center gap-1 cursor-pointer"
                >
                  <span>Voir la vitrine</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          ))}
        </div>
      </div>

      </div>
    </motion.div>
  );
};
