import React, { useState, useEffect } from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import {
  Building2,
  Send,
  CheckCircle2,
  MessageSquare,
  AlertCircle,
  Upload,
  LogIn,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import doualaMeetingImg from '../assets/images/douala_pme_meeting_1797261940103.jpg';

export const DemandesEntreprises: React.FC = () => {
  const { currentUser, openAuth } = useAuth();

  const [formData, setFormData] = useState({
    companyName: currentUser?.name || '',
    contactPerson: currentUser?.name || '',
    phoneWhatsApp: currentUser?.phone || '',
    email: currentUser?.email || '',
    location: 'Yaoundé, Cameroun',
    needType: 'Recrutement (CDI/CDD)',
    jobTitle: '',
    requiredSkills: '',
    yearsExperience: '1 à 3 ans',
    positionsCount: 1,
    startDate: 'Immédiate',
    salaryBudget: '',
  });

  useEffect(() => {
    if (currentUser) {
      setFormData((prev) => ({
        ...prev,
        companyName: prev.companyName || currentUser.name || '',
        contactPerson: prev.contactPerson || currentUser.name || '',
        email: prev.email || currentUser.email || '',
        phoneWhatsApp: prev.phoneWhatsApp || currentUser.phone || '',
      }));
    }
  }, [currentUser]);

  const [descFile, setDescFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<{
    message: string;
    whatsAppUrl: string;
    adminEmail: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileInputClick = (e: React.MouseEvent<HTMLInputElement>) => {
    if (!currentUser) {
      e.preventDefault();
      setErrorMessage(
        'Inscription ou connexion entreprise obligatoire : Votre entreprise doit être inscrite et connectée sur Mboko Jobs pour joindre un document ou soumettre une demande.'
      );
      openAuth();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!currentUser) {
      setErrorMessage(
        'Inscription ou connexion entreprise obligatoire : Votre entreprise doit être inscrite et connectée sur Mboko Jobs pour joindre un document ou soumettre une demande.'
      );
      openAuth();
      e.target.value = '';
      return;
    }
    if (e.target.files && e.target.files[0]) {
      setDescFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      setErrorMessage(
        'Inscription ou connexion entreprise obligatoire : Votre entreprise doit être inscrite et connectée sur Mboko Jobs pour soumettre une demande.'
      );
      openAuth();
      return;
    }

    if (
      !formData.companyName ||
      !formData.contactPerson ||
      !formData.phoneWhatsApp ||
      !formData.jobTitle
    ) {
      setErrorMessage(
        'Veuillez remplir les champs obligatoires (Nom Entreprise, Contact, Téléphone, Poste recherché).'
      );
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const payload = new FormData();
      Object.entries(formData).forEach(([k, v]) => payload.append(k, String(v)));
      if (descFile) payload.append('descriptionFile', descFile);

      const res = await fetch('/api/demandes-entreprises', {
        method: 'POST',
        body: payload,
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        setErrorMessage(
          data?.message || "Erreur serveur lors de l'enregistrement de votre demande."
        );
        return;
      }

      try {
        await addDoc(collection(db, 'employer_requests'), {
          ...formData,
          userId: currentUser.id,
          userEmail: currentUser.email,
          descriptionFileName: descFile ? descFile.name : null,
          createdAt: new Date().toISOString(),
          status: 'Reçue - En cours de qualification RH',
        });
      } catch (dbErr) {
        console.warn('Sauvegarde Firestore effectuée avec avertissement:', dbErr);
      }

      setSuccessData({
        message: data.message,
        whatsAppUrl: data.whatsAppUrl,
        adminEmail: data.adminEmail,
      });
    } catch (err) {
      console.error(err);
      setErrorMessage("Impossible d'enregistrer la demande pour le moment.");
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
        badge="Espace Recrutement Entreprises & PME"
        title="Exprimer un Besoin en"
        highlightText="Personnel & Stagiaires"
        description="Exprimez vos besoins RH (CDI, CDD, Stagiaires ou Freelance). Mboko Jobs qualifie le besoin et vous transmet les meilleurs profils présélectionnés sous 24h à 48h au Cameroun."
        image={doualaMeetingImg}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-6">
        {successData ? (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white border-2 border-emerald-500 rounded-3xl p-8 space-y-6 text-center shadow-2xl shadow-emerald-500/10"
          >
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-300 shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-900">Demande Enregistrée !</h2>
              <p className="text-emerald-700 text-sm font-bold">{successData.message}</p>
              <p className="text-xs text-slate-500">
                Copie de confirmation transmise à{' '}
                <span className="text-slate-900 font-mono font-bold">{successData.adminEmail}</span>.
              </p>
            </div>

            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl max-w-md mx-auto text-xs text-slate-700 space-y-2 text-left">
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                Transmettre directement sur WhatsApp :
              </div>
              <p className="font-medium">
                Cliquez ci-dessous pour transmettre automatiquement la fiche récapitulative calibrée de votre besoin au responsable RH Mboko Jobs (+1 289 630 1143).
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <a
                href={successData.whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-sm shadow-xl shadow-emerald-600/25 hover:scale-105 transition flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-5 h-5 text-white" />
                Ouvrir WhatsApp Service Client
              </a>

              <button
                onClick={() => {
                  setSuccessData(null);
                  setDescFile(null);
                }}
                className="w-full sm:w-auto px-6 py-3.5 bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-sm hover:bg-slate-200 transition cursor-pointer"
              >
                Autre demande
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleSubmit}
            className="bg-white border border-emerald-500/20 neon-emerald-ring rounded-3xl p-6 sm:p-10 space-y-8"
          >
            {currentUser ? (
              <div className="bg-emerald-50 border border-emerald-300/80 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-emerald-900 font-medium">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <span>
                      Compte Entreprise Connecté :{' '}
                      <strong className="text-emerald-950 font-bold">{currentUser.name}</strong>
                    </span>
                    <span className="block text-[11px] text-emerald-700 font-mono">
                      {currentUser.email}
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1 bg-emerald-200/80 text-emerald-800 rounded-lg text-[10px] font-black uppercase tracking-wider">
                  Espace Recruteur Vérifié
                </span>
              </div>
            ) : (
              <div className="bg-emerald-50/90 border-2 border-emerald-300 rounded-2xl p-5 space-y-3 shadow-lg shadow-emerald-600/5">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-emerald-600 text-white rounded-xl shrink-0 shadow-md">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-emerald-950">
                      Inscription / Connexion Entreprise Obligatoire
                    </h3>
                    <p className="text-xs text-emerald-900 leading-relaxed font-medium">
                      Les entreprises et PME ne peuvent pas exprimer de besoin en personnel sans être au préalable inscrites ou connectées. Inscrivez votre établissement gratuitement pour publier vos besoins.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openAuth}
                  className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Créer ou Se connecter à un Compte Entreprise</span>
                </button>
              </div>
            )}

            {errorMessage && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs flex items-center gap-3 font-medium">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Section 1: Entreprise & Contact */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                1. Informations de l'Entreprise & Contact RH
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nom de l'Entreprise / PME / Établissement{' '}
                    <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    placeholder="Ex: Boulangerie Moderne Yaoundé"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Personne à contacter <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    placeholder="Ex: Mme Claire Fondjo (Gérante)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Téléphone / WhatsApp direct <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phoneWhatsApp}
                    onChange={(e) => setFormData({ ...formData, phoneWhatsApp: e.target.value })}
                    placeholder="Ex: +237 6 77 00 11 22"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Email professionnel / Contact
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Ex: rh@votreentreprise.cm"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Localisation de l'Entreprise / Lieu de travail
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Ex: Douala Akwa / Yaoundé Bastos"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Caractéristiques */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-teal-600"></span>
                2. Caractéristiques du Besoin RH
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Type de Besoin</label>
                  <select
                    value={formData.needType}
                    onChange={(e) => setFormData({ ...formData, needType: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  >
                    <option value="Recrutement (CDI/CDD)">Recrutement (CDI / CDD)</option>
                    <option value="Stagiaires">Stagiaires Académiques / Pro</option>
                    <option value="Mission Freelance">Mission Freelance / Indépendant</option>
                    <option value="Prestation Ponctuelle">Prestation Ponctuelle / Extra</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Intitulé du Poste / Profil Recherché{' '}
                    <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.jobTitle}
                    onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                    placeholder="Ex: Commercial Terrain, Chauffeur, Développeur"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nombre de Postes
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.positionsCount}
                    onChange={(e) =>
                      setFormData({ ...formData, positionsCount: parseInt(e.target.value) || 1 })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Date de Début Souhaitée
                  </label>
                  <input
                    type="text"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    placeholder="Ex: Immédiate / Début du mois prochain"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Expérience minimale requise
                  </label>
                  <select
                    value={formData.yearsExperience}
                    onChange={(e) => setFormData({ ...formData, yearsExperience: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  >
                    <option value="Sans expérience (Débutant / Stagiaire)">
                      Sans expérience (Débutant / Stagiaire)
                    </option>
                    <option value="1 à 3 ans">1 à 3 ans</option>
                    <option value="3 à 5 ans">3 à 5 ans</option>
                    <option value="Plus de 5 ans">Plus de 5 ans</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Budget / Salaire ou Indemnité indicative (Optionnel)
                  </label>
                  <input
                    type="text"
                    value={formData.salaryBudget}
                    onChange={(e) => setFormData({ ...formData, salaryBudget: e.target.value })}
                    placeholder="Ex: 100 000 - 150 000 FCFA / mois"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Compétences clés & Missions principales
                  </label>
                  <textarea
                    rows={3}
                    value={formData.requiredSkills}
                    onChange={(e) => setFormData({ ...formData, requiredSkills: e.target.value })}
                    placeholder="Décrivez brièvement les tâches principales, les diplômes ou outils exigés..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                  ></textarea>
                </div>
              </div>
            </div>

            {/* Section 3: Document Upload */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 block">
                Fiche de Poste Détaillée / PDF (Optionnel)
              </label>
              <div className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-2xl p-4 bg-slate-50/50 text-center space-y-2 relative transition group">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onClick={handleFileInputClick}
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="w-6 h-6 text-emerald-600 mx-auto group-hover:scale-110 transition duration-300" />
                <span className="text-xs text-slate-700 block font-bold">
                  {descFile ? descFile.name : 'Joindre un PDF explicatif'}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-sm transition shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <span>Enregistrement en cours...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Envoyer ma Demande RH</span>
                  </>
                )}
              </button>
            </div>
          </motion.form>
        )}
      </div>
    </motion.div>
  );
};
