import React, { useState } from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import { 
  AlertCircle, 
  FileText, 
  Mail, 
  Award, 
  Users, 
  UserCheck, 
  Globe, 
  Linkedin, 
  Calendar, 
  CheckCircle2, 
  MessageSquare, 
  X
} from 'lucide-react';
import { motion } from 'motion/react';
import { JobService } from '../types';
import { initialServices } from '../data/mockData';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export const Services: React.FC = () => {
  const [selectedService, setSelectedService] = useState<JobService | null>(null);
  const [orderFormData, setOrderFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    details: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<{
    message: string;
    whatsAppUrl: string;
  } | null>(null);

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !orderFormData.fullName || !orderFormData.phone) return;

    setSubmitting(true);
    setOrderError(null);
    try {
      // 1. Call backend route (Supabase + Resend email)
      const res = await fetch('/api/services/commander', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceTitle: selectedService.title,
          ...orderFormData
        })
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        setOrderError(data?.message || 'Erreur serveur lors de l\'enregistrement de la commande.');
        return;
      }

      // 2. Save directly to Firestore database
      try {
        await addDoc(collection(db, 'service_orders'), {
          serviceId: selectedService.id,
          serviceTitle: selectedService.title,
          startingPrice: selectedService.startingPrice,
          category: selectedService.category,
          fullName: orderFormData.fullName,
          phone: orderFormData.phone,
          email: orderFormData.email || '',
          details: orderFormData.details || '',
          status: 'Enregistré',
          createdAt: new Date().toISOString()
        });
      } catch (fsErr) {
        console.warn('Firestore service_orders sync warning:', fsErr);
      }

      setOrderResult({
        message: data.message,
        whatsAppUrl: data.whatsAppUrl
      });
    } catch (err) {
      console.error(err);
      setOrderError('Erreur réseau lors de la commande. Veuillez réessayer.');
    } finally {
      setSubmitting(false);
    }
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'FileText': return <FileText className="w-6 h-6 text-orange-500" />;
      case 'Mail': return <Mail className="w-6 h-6 text-orange-500" />;
      case 'Award': return <Award className="w-6 h-6 text-orange-500" />;
      case 'Users': return <Users className="w-6 h-6 text-orange-500" />;
      case 'UserCheck': return <UserCheck className="w-6 h-6 text-orange-500" />;
      case 'Globe': return <Globe className="w-6 h-6 text-orange-500" />;
      case 'Linkedin': return <Linkedin className="w-6 h-6 text-orange-500" />;
      default: return <Calendar className="w-6 h-6 text-orange-500" />;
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
        badge="Catalogue de Services Professionnels RH"
        title="Accompagnement Sur Mesure pour"
        highlightText="Candidats & Entreprises"
        description="Rédaction professionnelle de CV aux normes internationales, lettres de motivation percutantes, coaching d'entretien et présélection RH sur mesure au Cameroun."
        image="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1600&auto=format&fit=crop&q=80"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-4">

      {/* SERVICES GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {initialServices.map((srv) => (
          <div 
            key={srv.id} 
            className="bg-white/90 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6 hover:border-orange-400 transition shadow-xl shadow-slate-200/50 relative overflow-hidden group"
          >
            {srv.popular && (
              <span className="absolute top-4 right-4 bg-gradient-to-r from-orange-500 to-orange-600 text-white font-extrabold text-[10px] px-3 py-1 rounded-full uppercase tracking-wider shadow-md shadow-orange-500/20">
                Très Demandé
              </span>
            )}

            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center">
                {getIcon(srv.iconName)}
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-700 font-mono tracking-wider">
                  {srv.category}
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 group-hover:text-orange-600 transition">
                  {srv.title}
                </h2>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                {srv.fullDesc}
              </p>

              {/* Benefits checklist */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Bénéfices clés :
                </span>
                <ul className="space-y-1.5 text-xs text-slate-700 font-medium">
                  {srv.benefits.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Price & CTA */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Tarif indicatif</span>
                <span className="text-sm font-extrabold text-orange-600 font-mono">{srv.startingPrice}</span>
              </div>

              <div className="flex gap-2">
                <a
                  href={`https://wa.me/12896301143?text=${encodeURIComponent(`Bonjour Mboko Jobs ! Je souhaite commander le service : ${srv.title}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                  <span>WhatsApp</span>
                </a>

                <button
                  onClick={() => {
                    setSelectedService(srv);
                    setOrderResult(null);
                  }}
                  className="px-4 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-orange-500/20 transition cursor-pointer"
                >
                  Commander
                </button>
              </div>
            </div>

          </div>
        ))}
      </div>

      {/* ORDER MODAL */}
      {selectedService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6"
          >
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] text-orange-600 font-bold uppercase">Commander un Service</span>
                <h3 className="text-lg font-extrabold text-slate-900">{selectedService.title}</h3>
              </div>
              <button onClick={() => setSelectedService(null)} className="text-slate-400 hover:text-slate-700 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {orderResult ? (
              <div className="text-center space-y-4 py-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="text-sm text-slate-900 font-extrabold">{orderResult.message}</p>
                <a
                  href={orderResult.whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition"
                >
                  <MessageSquare className="w-4 h-4 text-white" />
                  Valider immédiatement sur WhatsApp
                </a>
              </div>
            ) : (
              <form onSubmit={handleOrder} className="space-y-4">
                {orderError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{orderError}</span>
                  </div>
                )}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Nom et Prénom *</label>
                  <input
                    type="text"
                    required
                    value={orderFormData.fullName}
                    onChange={(e) => setOrderFormData({ ...orderFormData, fullName: e.target.value })}
                    placeholder="Ex: Carine Tchakounté"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Téléphone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={orderFormData.phone}
                    onChange={(e) => setOrderFormData({ ...orderFormData, phone: e.target.value })}
                    placeholder="Ex: +237 6 77 00 11 22"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Précisions ou instructions</label>
                  <textarea
                    rows={3}
                    value={orderFormData.details}
                    onChange={(e) => setOrderFormData({ ...orderFormData, details: e.target.value })}
                    placeholder="Saisissez vos exigences particulières, délais ou éléments de votre commande..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 font-medium"
                  ></textarea>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedService(null)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-orange-500/20 transition cursor-pointer"
                  >
                    Confirmer la commande
                  </button>
                </div>
              </form>
            )}

          </motion.div>
        </div>
      )}

      </div>
    </motion.div>
  );
};
