import React, { useState } from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import {
  PhoneCall,
  MessageSquare,
  Mail,
  MapPin,
  Facebook,
  Video,
  Youtube,
  Send,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { sendContactMessageEmail } from '../services/emailConfig';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import officeTeamImg from '../assets/images/cameroon_office_team_1797261938820.jpg';

export const Contact: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: "Demande d'information",
    message: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const result = await sendContactMessageEmail({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        subject: formData.subject,
        message: formData.message,
      });

      if (!result.success) {
        setErrorMessage(result.message || "Impossible d'envoyer le message pour le moment.");
        return;
      }

      try {
        await addDoc(collection(db, 'contact_messages'), {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          subject: formData.subject,
          message: formData.message,
          createdAt: new Date().toISOString(),
          status: 'Nouveau',
        });
      } catch (dbErr) {
        console.warn('Sauvegarde Firestore message contact avec avertissement:', dbErr);
      }

      setSubmitted(true);
    } catch (err) {
      console.error('Contact submit error:', err);
      setErrorMessage("Erreur réseau lors de l'envoi du message. Veuillez réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  const cleanPhone = '12896301143';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="pb-12"
    >
      <PageHeroHeader
        badge="Service Client & Assistance RH 7j/7"
        title="Contact & Support"
        highlightText="Mboko Jobs Cameroun"
        description="Notre équipe basée à Yaoundé et Douala est à votre écoute pour vous assister dans votre dépôt de CV, vos concours administratifs ou vos besoins en recrutement."
        image={officeTeamImg}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 space-y-4 shadow-xl shadow-slate-200/50">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                Ligne Directe Service Client
              </h2>

              <div className="space-y-3 text-xs">
                <a
                  href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                    'Bonjour Mboko Jobs ! Je souhaite avoir des informations sur vos services.'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-extrabold rounded-2xl flex items-center justify-between hover:scale-[1.02] transition shadow-lg shadow-emerald-600/20"
                >
                  <div className="flex items-center gap-3">
                    <MessageSquare className="w-5 h-5 text-white" />
                    <div>
                      <span className="block text-xs font-extrabold">WhatsApp Direct</span>
                      <span className="text-[11px] font-mono font-medium">+1 (289) 630 1143</span>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-white" />
                </a>

                <a
                  href={`tel:+${cleanPhone}`}
                  className="p-3.5 bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100 rounded-2xl flex items-center justify-between transition font-medium"
                >
                  <div className="flex items-center gap-3">
                    <PhoneCall className="w-5 h-5 text-emerald-600" />
                    <div>
                      <span className="block text-xs font-bold text-slate-900">
                        Appel Téléphonique Direct
                      </span>
                      <span className="text-[11px] font-mono text-emerald-700 font-bold">
                        +1 (289) 630 1143
                      </span>
                    </div>
                  </div>
                </a>

                <a
                  href="mailto:mbokojobs@gmail.com"
                  className="p-3.5 bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100 rounded-2xl flex items-center justify-between transition font-medium"
                >
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-emerald-600" />
                    <div>
                      <span className="block text-xs font-bold text-slate-900">Email Officiel</span>
                      <span className="text-[11px] font-mono text-emerald-700 font-bold">
                        mbokojobs@gmail.com
                      </span>
                    </div>
                  </div>
                </a>
              </div>
            </div>

            <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 space-y-4 shadow-xl shadow-slate-200/50">
              <h2 className="text-lg font-extrabold text-slate-900">
                Nos Réseaux Sociaux & Communauté
              </h2>

              <div className="grid grid-cols-2 gap-3 text-xs font-medium">
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 hover:text-emerald-700 transition flex items-center gap-2"
                >
                  <Facebook className="w-4 h-4 text-blue-600" /> Facebook Mboko
                </a>

                <a
                  href="https://tiktok.com"
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 hover:text-emerald-700 transition flex items-center gap-2"
                >
                  <Video className="w-4 h-4 text-slate-900" /> TikTok Mboko Jobs
                </a>

                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 hover:text-emerald-700 transition flex items-center gap-2"
                >
                  <Youtube className="w-4 h-4 text-red-600" /> YouTube Mboko
                </a>

                <a
                  href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                    "Bonjour Mboko Jobs ! Je souhaite rejoindre le groupe WhatsApp officiel des offres d'emploi."
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 hover:underline transition flex items-center gap-2 font-bold"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-600" /> Groupe WhatsApp
                </a>
              </div>
            </div>

            <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 space-y-3 shadow-xl shadow-slate-200/50">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                <MapPin className="w-4 h-4 text-emerald-600" />
                Siège & Présence
              </div>
              <p className="text-xs text-slate-600 font-medium">
                Yaoundé, Cameroun (Couverture nationale : Douala, Bafoussam, Garoua, Bamenda) & Diaspora Africaine.
              </p>
              <div className="w-full h-32 bg-emerald-50/50 border border-emerald-200/70 rounded-2xl flex items-center justify-center gap-2 text-emerald-800 text-xs font-mono font-bold">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>Réseau National Mboko Jobs Cameroun</span>
              </div>
            </div>
          </div>

          <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl shadow-slate-200/50">
            <h2 className="text-xl font-extrabold text-slate-900">Formulaire de Contact</h2>

            {submitted ? (
              <div className="p-6 bg-emerald-50 border border-emerald-300 rounded-2xl text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h3 className="text-base font-extrabold text-slate-900">Message Envoyé !</h3>
                <p className="text-xs text-slate-600 font-medium">
                  Merci {formData.name}. Notre équipe vous recontactera à l'adresse{' '}
                  <span className="text-emerald-700 font-bold">{formData.email}</span> ou par WhatsApp sous 24h.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Envoyer un autre message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Votre Nom *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ex: Joseph Manga"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 transition font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Votre Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Ex: joseph@gmail.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 transition font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Téléphone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Ex: +237 6 99 00 11 22"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 transition font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Sujet de votre message
                  </label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 transition font-medium"
                  >
                    <option value="Demande d'information">Demande d'information générale</option>
                    <option value="Question Dépôt CV">Question sur le Dépôt de CV</option>
                    <option value="Demande Recrutement PME">Demande de Recrutement PME</option>
                    <option value="Création Mini-site">Création de Mini-site Vitrine</option>
                    <option value="Partenariat">Partenariat / Autre</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Votre Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Écrivez votre message ici..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 transition font-medium"
                  ></textarea>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Envoi en cours...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Envoyer le Message</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
