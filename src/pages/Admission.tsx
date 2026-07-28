import React, { useState } from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import { 
  FileCheck, 
  Upload, 
  CheckCircle2, 
  MessageSquare, 
  AlertCircle, 
  Send, 
  FileText, 
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { motion } from 'motion/react';

export const Admission: React.FC = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    cityCountry: 'Yaoundé, Cameroun',
    domain: '',
    educationLevel: 'Licence / Master',
    experienceLevel: '1 à 3 ans',
    contractType: 'CDI' as 'CDI' | 'CDD' | 'Stage' | 'Freelance' | 'Autre',
    message: ''
  });

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [coverLetterFile, setCoverLetterFile] = useState<File | null>(null);
  
  const [submitting, setSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState<{
    message: string;
    whatsAppUrl: string;
    adminEmail: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
        setErrorMessage('Le fichier CV doit être obligatoirement au format PDF.');
        return;
      }
      setErrorMessage(null);
      setCvFile(file);
    }
  };

  const handleLetterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCoverLetterFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.phone || !formData.email || !formData.domain) {
      setErrorMessage('Veuillez remplir les champs obligatoires marqués d\'une étoile (*).');
      return;
    }

    if (!cvFile) {
      setErrorMessage('Veuillez sélectionner votre fichier CV (au format PDF).');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const payload = new FormData();
      payload.append('fullName', formData.fullName);
      payload.append('phone', formData.phone);
      payload.append('email', formData.email);
      payload.append('cityCountry', formData.cityCountry);
      payload.append('domain', formData.domain);
      payload.append('educationLevel', formData.educationLevel);
      payload.append('experienceLevel', formData.experienceLevel);
      payload.append('contractType', formData.contractType);
      payload.append('message', formData.message);

      if (cvFile) payload.append('cvFile', cvFile);
      if (coverLetterFile) payload.append('coverLetterFile', coverLetterFile);

      const res = await fetch('/api/admission', {
        method: 'POST',
        body: payload
      });

      const data = await res.json();
      if (data.success) {
        setSuccessResult({
          message: data.message,
          whatsAppUrl: data.whatsAppUrl,
          adminEmail: data.adminEmail
        });
      } else {
        setErrorMessage(data.message || 'Erreur lors de l\'envoi de votre dossier.');
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('Impossible d\'envoyer le formulaire pour le moment. Réessayez.');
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
        badge="Espace Candidat & Admission CVthèque"
        title="Dépôt de CV &"
        highlightText="Passerelle Directe PME"
        description="Déposez votre CV en PDF. Votre profil sera enregistré dans la CVthèque Mboko Jobs et recommandé en priorité à nos entreprises et TPE/PME partenaires au Cameroun (Yaoundé, Douala, Bafoussam, Garoua)."
        image="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=1600&auto=format&fit=crop&q=80"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-4">

      {/* SUCCESS CONFIRMATION MODAL / BOX */}
      {successResult ? (
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white/90 backdrop-blur-xl border-2 border-emerald-500 rounded-3xl p-8 space-y-6 text-center shadow-2xl shadow-emerald-500/15 ring-1 ring-emerald-500/20"
        >
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-300 shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-slate-900">CV Déposé avec Succès !</h2>
            <p className="text-emerald-700 text-sm font-bold">{successResult.message}</p>
            <p className="text-xs text-slate-600 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl font-medium">
              ✉️ Un email de confirmation automatique via Nodemailer a été envoyé à votre adresse <span className="text-slate-900 font-mono font-bold">{formData.email}</span>.
            </p>
          </div>

          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl max-w-md mx-auto text-xs text-slate-700 space-y-3 text-left">
            <div className="font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-500" />
              Étape suivante Recommandée :
            </div>
            <p className="font-medium">
              Pour accélérer la qualification de votre profil par notre consultant RH, envoyez un message direct sur notre WhatsApp officiel (+1 289 630 1143).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a
              href={successResult.whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-6 py-3.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-sm shadow-xl shadow-orange-500/25 hover:scale-105 transition flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-5 h-5 text-white" />
              Confirmer sur WhatsApp Direct
            </a>

            <button
              onClick={() => {
                setSuccessResult(null);
                setCvFile(null);
                setCoverLetterFile(null);
              }}
              className="w-full sm:w-auto px-6 py-3.5 bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-sm hover:bg-slate-200 transition"
            >
              Déposer un autre CV
            </button>
          </div>
        </motion.div>
      ) : (
        /* FORMULAR CANDIDAT */
        <form onSubmit={handleSubmit} className="bg-white/80 backdrop-blur-xl border border-emerald-500/20 hover:border-orange-400/40 rounded-3xl p-6 sm:p-10 space-y-8 shadow-xl shadow-slate-200/50 ring-1 ring-emerald-500/5 transition-all">
          
          {errorMessage && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs flex items-center gap-3 animate-in fade-in font-medium">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: Coordonnées */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-orange-600 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span>
              1. Informations Personnelles & Contacts
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nom et Prénom <span className="text-orange-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Ex: Alain Tagne"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Numéro Téléphone / WhatsApp <span className="text-orange-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Ex: +237 6 99 00 11 22"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Adresse Email <span className="text-orange-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Ex: alain.tagne@gmail.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Ville / Pays de résidence <span className="text-orange-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.cityCountry}
                  onChange={(e) => setFormData({ ...formData, cityCountry: e.target.value })}
                  placeholder="Ex: Yaoundé, Cameroun"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white transition"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Profil & Contrat */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
              2. Profil Professionnel & Préférences
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Domaine de compétence / Métier recherché <span className="text-orange-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.domain}
                  onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                  placeholder="Ex: Comptabilité, Maintenance Réseau, Vente"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Type de contrat souhaité
                </label>
                <select
                  value={formData.contractType}
                  onChange={(e) => setFormData({ ...formData, contractType: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                >
                  <option value="CDI">CDI (Plein temps)</option>
                  <option value="CDD">CDD (Contrat déterminé)</option>
                  <option value="Stage">Stage académique / professionnel</option>
                  <option value="Freelance">Freelance / Prestation</option>
                  <option value="Autre">Autre / Indifférent</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Niveau d'étude
                </label>
                <select
                  value={formData.educationLevel}
                  onChange={(e) => setFormData({ ...formData, educationLevel: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                >
                  <option value="BEPC / Probatoire / BAC">BEPC / Probatoire / BAC</option>
                  <option value="BTS / HND / DUT">BTS / HND / DUT</option>
                  <option value="Licence / Bachelor">Licence / Bachelor</option>
                  <option value="Master / Diplôme d'Ingénieur">Master / Diplôme d'Ingénieur</option>
                  <option value="Doctorat / Autre">Doctorat / Autre</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Niveau d'expérience
                </label>
                <select
                  value={formData.experienceLevel}
                  onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
                >
                  <option value="Débutant / Sans expérience">Débutant / Sans expérience</option>
                  <option value="1 à 3 ans">1 à 3 ans d'expérience</option>
                  <option value="3 à 5 ans">3 à 5 ans d'expérience</option>
                  <option value="Plus de 5 ans">Plus de 5 ans d'expérience</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Document Uploads */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-orange-600 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span>
              3. Pièces Jointes (CV PDF Obligatoire)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* CV File Upload */}
              <div className="border-2 border-dashed border-orange-200 hover:border-orange-500 rounded-2xl p-5 bg-orange-50/30 text-center space-y-2 transition relative group">
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  required
                  onChange={handleCvChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <FileText className="w-8 h-8 text-orange-500 mx-auto group-hover:scale-110 transition duration-300" />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    {cvFile ? cvFile.name : 'Importer votre CV (PDF obligatoire) *'}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {cvFile ? `${(cvFile.size / 1024 / 1024).toFixed(2)} MB - Fichier sélectionné` : 'Cliquez ou glissez votre fichier PDF ici'}
                  </span>
                </div>
              </div>

              {/* Cover Letter Upload */}
              <div className="border-2 border-dashed border-emerald-200 hover:border-emerald-500 rounded-2xl p-5 bg-emerald-50/30 text-center space-y-2 transition relative group">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleLetterChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="w-8 h-8 text-emerald-600 mx-auto group-hover:scale-110 transition duration-300" />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    {coverLetterFile ? coverLetterFile.name : 'Lettre de motivation (Optionnelle)'}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {coverLetterFile ? 'Fichier sélectionné' : 'PDF ou Word autorisés'}
                  </span>
                </div>
              </div>

            </div>
          </div>

          {/* Section 4: Remarques */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Message / Remarques complémentaires
            </label>
            <textarea
              rows={3}
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Précisez votre disponibilité, vos prétentions salariales indicatives ou vos objectifs particuliers..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white transition font-medium"
            ></textarea>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Données confidentielles et sécurisées par Mboko Jobs</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-orange-500 via-orange-600 to-emerald-600 hover:from-orange-600 hover:to-emerald-700 text-white font-extrabold rounded-xl text-sm transition shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <span>Transmission du dossier...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Soumettre mon CV</span>
                </>
              )}
            </button>
          </div>

        </form>
      )}

      </div>
    </motion.div>
  );
};

