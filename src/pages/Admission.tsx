import React, { useState, useEffect } from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import {
  Upload,
  CheckCircle2,
  MessageSquare,
  AlertCircle,
  Send,
  FileText,
  ShieldCheck,
  Lock,
  LogIn,
} from 'lucide-react';
import { motion } from 'motion/react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { sendAdmissionApplicationEmail } from '../services/emailConfig';
import { useAuth } from '../context/AuthContext';
import officeTeamImg from '../assets/images/cameroon_office_team_1797261938820.jpg';

export const Admission: React.FC = () => {
  const { currentUser, openAuth } = useAuth();

  const [formData, setFormData] = useState({
    fullName: currentUser?.name || '',
    phone: currentUser?.phone || '',
    email: currentUser?.email || '',
    cityCountry: 'Yaoundé, Cameroun',
    domain: '',
    educationLevel: 'Licence / Master',
    experienceLevel: '1 à 3 ans',
    contractType: 'CDI' as 'CDI' | 'CDD' | 'Stage' | 'Freelance' | 'Autre',
    message: '',
  });

  useEffect(() => {
    if (currentUser) {
      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || currentUser.name || '',
        email: prev.email || currentUser.email || '',
        phone: prev.phone || currentUser.phone || '',
      }));
    }
  }, [currentUser]);

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [coverLetterFile, setCoverLetterFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState<{
    message: string;
    whatsAppUrl: string;
    adminEmail: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileInputClick = (e: React.MouseEvent<HTMLInputElement>) => {
    if (!currentUser) {
      e.preventDefault();
      setErrorMessage(
        'Inscription ou connexion obligatoire : Vous devez obligatoirement créer un compte ou vous connecter sur Mboko Jobs pour déposer votre CV.'
      );
      openAuth();
    }
  };

  const handleCvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!currentUser) {
      setErrorMessage(
        'Inscription ou connexion obligatoire : Vous devez obligatoirement créer un compte ou vous connecter sur Mboko Jobs pour déposer votre CV.'
      );
      openAuth();
      e.target.value = '';
      return;
    }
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
    if (!currentUser) {
      setErrorMessage(
        'Inscription ou connexion obligatoire : Vous devez obligatoirement créer un compte ou vous connecter sur Mboko Jobs pour déposer votre CV.'
      );
      openAuth();
      e.target.value = '';
      return;
    }
    if (e.target.files && e.target.files[0]) {
      setCoverLetterFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      setErrorMessage(
        'Inscription ou connexion obligatoire : Vous devez obligatoirement créer un compte ou vous connecter sur Mboko Jobs pour déposer votre CV.'
      );
      openAuth();
      return;
    }

    if (!formData.fullName || !formData.phone || !formData.email || !formData.domain) {
      setErrorMessage("Veuillez remplir les champs obligatoires marqués d'une étoile (*).");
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

      const apiResult = await sendAdmissionApplicationEmail(payload);

      if (apiResult.success) {
        const whatsAppUrl =
          apiResult.whatsAppUrl ||
          `https://wa.me/12896301143?text=${encodeURIComponent(
            `Bonjour Mboko Jobs !\nJe dépose mon CV pour ${formData.domain}.\nNom: ${formData.fullName}\nTel: ${formData.phone}`
          )}`;

        try {
          await addDoc(collection(db, 'applications'), {
            fullName: formData.fullName,
            phone: formData.phone,
            email: formData.email,
            cityCountry: formData.cityCountry,
            domain: formData.domain,
            educationLevel: formData.educationLevel,
            experienceLevel: formData.experienceLevel,
            contractType: formData.contractType,
            message: formData.message,
            cvFileName: cvFile ? cvFile.name : 'CV.pdf',
            status: 'Reçu',
            createdAt: new Date().toISOString(),
          });
        } catch (fsErr) {
          console.warn(
            'Erreur synchronisation Firestore (candidature enregistrée côté serveur):',
            fsErr
          );
        }

        setSuccessResult({
          message:
            apiResult.message ||
            "Votre candidature a été déposée avec succès et transmise à l'équipe Mboko Jobs !",
          whatsAppUrl,
          adminEmail: apiResult.adminEmail || 'mbokojobs@gmail.com',
        });
      } else {
        setErrorMessage(apiResult.message || "Erreur lors de l'envoi de votre dossier.");
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Impossible d'envoyer le formulaire pour le moment. Réessayez.");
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
        badge="Espace Candidat & Admission CVthèque"
        title="Dépôt de CV &"
        highlightText="Accès Direct PME"
        description="Déposez votre CV en PDF. Votre profil sera enregistré dans la CVthèque Mboko Jobs et recommandé en priorité à nos entreprises et TPE/PME partenaires au Cameroun (Yaoundé, Douala, Bafoussam, Garoua)."
        image={officeTeamImg}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-6">
        {successResult ? (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white/95 backdrop-blur-xl border-2 border-emerald-500 rounded-3xl p-8 space-y-6 text-center shadow-2xl shadow-emerald-500/15 ring-1 ring-emerald-500/20"
          >
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-300 shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-900">CV Déposé avec Succès !</h2>
              <p className="text-emerald-700 text-sm font-bold">{successResult.message}</p>
              <p className="text-xs text-slate-600 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl font-medium">
                Un email de confirmation automatique a été envoyé à votre adresse{' '}
                <span className="text-slate-900 font-mono font-bold">{formData.email}</span>.
              </p>
            </div>

            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl max-w-md mx-auto text-xs text-slate-700 space-y-3 text-left">
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Étape suivante recommandée :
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
                className="w-full sm:w-auto px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-sm shadow-xl shadow-emerald-600/25 hover:scale-105 transition flex items-center justify-center gap-2"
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
                className="w-full sm:w-auto px-6 py-3.5 bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-sm hover:bg-slate-200 transition cursor-pointer"
              >
                Déposer un autre CV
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
            className="bg-white border border-emerald-500/20 neon-emerald-ring rounded-3xl p-6 sm:p-10 space-y-8 transition-all"
          >
            {currentUser ? (
              <div className="bg-emerald-50 border border-emerald-300/80 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-emerald-900 font-medium">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <span>
                      Connecté(e) en tant que{' '}
                      <strong className="text-emerald-950 font-bold">{currentUser.name}</strong>
                    </span>
                    <span className="block text-[11px] text-emerald-700 font-mono">
                      {currentUser.email}
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1 bg-emerald-200/80 text-emerald-800 rounded-lg text-[10px] font-black uppercase tracking-wider">
                  Compte Candidat Actif
                </span>
              </div>
            ) : (
              <div className="bg-emerald-50/90 border-2 border-emerald-300 rounded-2xl p-5 space-y-3 shadow-lg shadow-emerald-600/5">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-emerald-600 text-white rounded-xl shrink-0 shadow-md">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-emerald-950">
                      Inscription ou Connexion Obligatoire
                    </h3>
                    <p className="text-xs text-emerald-900 leading-relaxed font-medium">
                      Vous ne pouvez pas soumettre votre CV sans être au préalable inscrit ou connecté. Créez votre compte gratuitement en 1 minute pour déposer votre dossier et suivre vos candidatures.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openAuth}
                  className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Se connecter / S'inscrire gratuitement</span>
                </button>
              </div>
            )}

            {errorMessage && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs flex items-center gap-3 font-medium">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Section 1: Coordonnées */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                1. Informations Personnelles & Contacts
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nom et Prénom <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Ex: Alain Tagne"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Numéro Téléphone / WhatsApp <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Ex: +237 6 99 00 11 22"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Adresse Email <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Ex: alain.tagne@gmail.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Ville / Pays de résidence <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.cityCountry}
                    onChange={(e) => setFormData({ ...formData, cityCountry: e.target.value })}
                    placeholder="Ex: Yaoundé, Cameroun"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Profil & Contrat */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-teal-600"></span>
                2. Profil Professionnel & Préférences
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Domaine de compétence / Métier recherché{' '}
                    <span className="text-emerald-600">*</span>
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
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contractType: e.target.value as 'CDI' | 'CDD' | 'Stage' | 'Freelance' | 'Autre',
                      })
                    }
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
                  <label className="text-xs font-bold text-slate-700 block mb-1">Niveau d'étude</label>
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
              <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                3. Pièces Jointes (CV PDF Obligatoire)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border-2 border-dashed border-emerald-300 hover:border-emerald-600 rounded-2xl p-5 bg-emerald-50/40 text-center space-y-2 transition relative group">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    required
                    onClick={handleFileInputClick}
                    onChange={handleCvChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <FileText className="w-8 h-8 text-emerald-600 mx-auto group-hover:scale-110 transition duration-300" />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      {cvFile ? cvFile.name : 'Importer votre CV (PDF obligatoire) *'}
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {cvFile
                        ? `${(cvFile.size / 1024 / 1024).toFixed(2)} MB - Fichier sélectionné`
                        : 'Cliquez ou glissez votre fichier PDF ici'}
                    </span>
                  </div>
                </div>

                <div className="border-2 border-dashed border-teal-200 hover:border-teal-500 rounded-2xl p-5 bg-teal-50/30 text-center space-y-2 transition relative group">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onClick={handleFileInputClick}
                    onChange={handleLetterChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Upload className="w-8 h-8 text-teal-600 mx-auto group-hover:scale-110 transition duration-300" />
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
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition font-medium"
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
                className="w-full sm:w-auto px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-sm transition shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
          </motion.form>
        )}
      </div>
    </motion.div>
  );
};
