import React, { useState, useEffect } from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  CheckCircle2,
  MessageSquare,
  Building2,
  X,
  AlertCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { RecruitmentEvent } from '../types';
import { safeFetchJson } from '../lib/api';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import doualaMeetingImg from '../assets/images/douala_pme_meeting_1797261940103.jpg';
import officeTeamImg from '../assets/images/cameroon_office_team_1797261938820.jpg';

export const Events: React.FC = () => {
  const [events, setEvents] = useState<RecruitmentEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<RecruitmentEvent | null>(null);

  const [regFormData, setRegFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    profileType: 'Candidat' as 'Candidat' | 'Entreprise',
  });

  const [showProposalForm, setShowProposalForm] = useState(false);
  const [propFormData, setPropFormData] = useState({
    companyName: '',
    contactPerson: '',
    phoneWhatsApp: '',
    email: '',
    eventDate: '',
    eventType: 'Job Dating Présentiel',
    targetProfiles: '',
    expectedParticipants: 30,
    description: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{
    text: string;
    whatsAppUrl?: string;
  } | null>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = () => {
    safeFetchJson('/api/evenements').then((data) => {
      if (data?.success && Array.isArray(data.events)) setEvents(data.events);
    });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent || !regFormData.fullName || !regFormData.phone) return;

    setSubmitting(true);
    setFeedbackMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/evenements/inscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: selectedEvent.id,
          ...regFormData,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setErrorMessage(data?.message || "Erreur lors de l'inscription à l'événement.");
        return;
      }

      try {
        await addDoc(collection(db, 'event_registrations'), {
          eventId: selectedEvent.id,
          eventTitle: selectedEvent.title,
          fullName: regFormData.fullName,
          email: regFormData.email || '',
          phone: regFormData.phone,
          profileType: regFormData.profileType,
          status: 'Confirmé',
          createdAt: new Date().toISOString(),
        });
      } catch (fsErr) {
        console.warn('Firestore event_registrations warning:', fsErr);
      }

      setFeedbackMessage({
        text: data.message,
        whatsAppUrl: data.whatsAppUrl,
      });
      setSelectedEvent(null);
      fetchEvents();
    } catch (err) {
      console.error('Erreur inscription événement:', err);
      setErrorMessage("Erreur réseau lors de l'inscription. Veuillez réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleProposeEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propFormData.companyName || !propFormData.contactPerson || !propFormData.phoneWhatsApp)
      return;

    setSubmitting(true);
    setFeedbackMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/evenements/proposer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(propFormData),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setErrorMessage(data?.message || "Erreur lors de l'enregistrement de votre proposition.");
        return;
      }

      try {
        await addDoc(collection(db, 'event_proposals'), {
          companyName: propFormData.companyName,
          contactPerson: propFormData.contactPerson,
          phoneWhatsApp: propFormData.phoneWhatsApp,
          email: propFormData.email || '',
          eventDate: propFormData.eventDate || '',
          eventType: propFormData.eventType,
          targetProfiles: propFormData.targetProfiles || '',
          expectedParticipants: propFormData.expectedParticipants || 30,
          description: propFormData.description || '',
          status: 'En attente de validation',
          createdAt: new Date().toISOString(),
        });
      } catch (fsErr) {
        console.warn('Firestore event_proposals warning:', fsErr);
      }

      setFeedbackMessage({
        text: data.message,
        whatsAppUrl: data.whatsAppUrl,
      });
      setShowProposalForm(false);
    } catch (err) {
      console.error('Erreur proposition événement:', err);
      setErrorMessage("Erreur réseau lors de l'envoi de la proposition.");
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
        badge="Salons, Job Datings & Forums Emploi"
        title="Événements de Recrutement &"
        highlightText="Rencontres Pro au Cameroun"
        description="Participez à nos sessions de Job Dating en présentiel à Yaoundé et Douala, webinars de préparation RH et salons de recrutement PME. Inscrivez-vous gratuitement."
        image={doualaMeetingImg}
        primaryActionText={
          showProposalForm ? 'Masquer la Proposition' : 'Organiser un Événement RH PME'
        }
        onPrimaryAction={() => {
          setShowProposalForm(!showProposalForm);
          setSelectedEvent(null);
          setFeedbackMessage(null);
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-6">
        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-medium flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {feedbackMessage && (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-6 text-center space-y-4 shadow-lg shadow-emerald-500/10"
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <p className="text-sm font-extrabold text-slate-900">{feedbackMessage.text}</p>
            {feedbackMessage.whatsAppUrl && (
              <a
                href={feedbackMessage.whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 hover:scale-105 transition"
              >
                <MessageSquare className="w-4 h-4 text-white" />
                Valider mon inscription sur WhatsApp
              </a>
            )}
          </motion.div>
        )}

        {showProposalForm && (
          <motion.form
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleProposeEvent}
            className="bg-white/95 backdrop-blur-md border border-emerald-500/20 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl shadow-slate-200/50"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-600" />
                Proposer un Événement de Recrutement (Entreprises)
              </h3>
              <span className="text-xs text-emerald-700 font-mono font-bold">
                Organisation Mboko Jobs
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nom de l'Entreprise *
                </label>
                <input
                  type="text"
                  required
                  value={propFormData.companyName}
                  onChange={(e) => setPropFormData({ ...propFormData, companyName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Personne de contact *
                </label>
                <input
                  type="text"
                  required
                  value={propFormData.contactPerson}
                  onChange={(e) =>
                    setPropFormData({ ...propFormData, contactPerson: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Téléphone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={propFormData.phoneWhatsApp}
                  onChange={(e) =>
                    setPropFormData({ ...propFormData, phoneWhatsApp: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Date souhaitée</label>
                <input
                  type="text"
                  value={propFormData.eventDate}
                  onChange={(e) => setPropFormData({ ...propFormData, eventDate: e.target.value })}
                  placeholder="Ex: 25 Septembre"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white font-medium"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Profils recherchés & Objectifs
                </label>
                <textarea
                  rows={3}
                  value={propFormData.description}
                  onChange={(e) => setPropFormData({ ...propFormData, description: e.target.value })}
                  placeholder="Précisez le nombre de postes, la localisation et le type de candidats recherchés..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white font-medium"
                ></textarea>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer"
              >
                Envoyer la proposition
              </button>
            </div>
          </motion.form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {events.map((evt, idx) => (
            <motion.div
              key={evt.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.2) }}
              whileHover={{ y: -4 }}
              className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl overflow-hidden hover:border-emerald-400 transition shadow-xl shadow-slate-200/50 flex flex-col justify-between space-y-4 p-6"
            >
              <div className="space-y-4">
                {evt.imageUrl && (
                  <img
                    src={evt.imageUrl}
                    alt={evt.title}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = officeTeamImg;
                    }}
                    className="w-full h-40 object-cover rounded-2xl border border-slate-100 shadow-sm"
                  />
                )}

                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
                    {evt.format}
                  </span>
                  <span className="text-xs text-slate-500 font-mono font-medium flex items-center gap-1 tabular-nums">
                    <Users className="w-3.5 h-3.5 text-emerald-600" /> {evt.registeredCount} inscrits
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">{evt.title}</h3>
                  <div className="space-y-1 text-xs text-slate-600 mt-2 font-medium">
                    <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {evt.date} • {evt.time}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{evt.location}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed font-normal">
                  {evt.description}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {evt.targetProfiles.map((tp, i) => (
                    <span
                      key={i}
                      className="bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200"
                    >
                      {tp}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button
                  onClick={() => {
                    setSelectedEvent(evt);
                    setShowProposalForm(false);
                    setFeedbackMessage(null);
                  }}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Je veux participer</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Inscription à l'événement
                  </h3>
                  <p className="text-xs text-emerald-700 font-bold">{selectedEvent.title}</p>
                </div>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nom et Prénom *
                  </label>
                  <input
                    type="text"
                    required
                    value={regFormData.fullName}
                    onChange={(e) => setRegFormData({ ...regFormData, fullName: e.target.value })}
                    placeholder="Ex: Paul Atangana"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Numéro Téléphone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={regFormData.phone}
                    onChange={(e) => setRegFormData({ ...regFormData, phone: e.target.value })}
                    placeholder="Ex: +237 6 99 00 11 22"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Adresse Email
                  </label>
                  <input
                    type="email"
                    value={regFormData.email}
                    onChange={(e) => setRegFormData({ ...regFormData, email: e.target.value })}
                    placeholder="Ex: paul@gmail.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Vous êtes :</label>
                  <select
                    value={regFormData.profileType}
                    onChange={(e) =>
                      setRegFormData({
                        ...regFormData,
                        profileType: e.target.value as 'Candidat' | 'Entreprise',
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                  >
                    <option value="Candidat">Candidat (Chercheur d'emploi / Stage)</option>
                    <option value="Entreprise">Entreprise / Recruteur</option>
                  </select>
                </div>

                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold neon-emerald-btn rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer"
                  >
                    Confirmer mon Inscription
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
