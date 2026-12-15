import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { addDoc, collection } from 'firebase/firestore';
import {
  Building2,
  CheckCircle2,
  Clock,
  XCircle,
  Upload,
  FileCheck,
  PlusCircle,
  Briefcase,
  MapPin,
  Trash2,
  PauseCircle,
  PlayCircle,
  Globe,
  ShieldCheck,
  Lock,
  Loader2,
  AlertCircle,
  Eye,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/firebase';
import {
  CAMEROON_CONTRACT_TYPES,
  CAMEROON_SECTORS,
  CAMEROON_CITIES,
} from '../data/searchConstants';
import type { CompanyVerificationRecord, OpportunityItem } from '../types';

interface EnterpriseDashboardProps {
  setActiveTab: (tab: string) => void;
  onOpenAuth: () => void;
}

export const EnterpriseDashboard: React.FC<EnterpriseDashboardProps> = ({
  setActiveTab,
  onOpenAuth,
}) => {
  const { currentUser, getIdToken, refreshProfile } = useAuth();
  const [verification, setVerification] = useState<CompanyVerificationRecord | null>(null);
  const [myOpportunities, setMyOpportunities] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  // Re-upload verification document state
  const [rccmNumber, setRccmNumber] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Document viewer
  const [docPreview, setDocPreview] = useState<{
    name: string;
    mimeType: string;
    url: string;
  } | null>(null);

  // Publish job form state
  const [isPublishing, setIsPublishing] = useState(false);
  const [formState, setFormState] = useState({
    title: '',
    type: 'Emploi' as 'Emploi' | 'Stage',
    contractType: 'CDI',
    sector: CAMEROON_SECTORS[0] as string,
    location: 'Douala',
    deadline: '',
    salaryOrStipend: '',
    degreeRequired: 'Bac+3 / Licence',
    whatsAppContact: '237699001122',
    description: '',
    requirements: '',
  });

  const isCompanyOrAdmin =
    currentUser?.role === 'entreprise' || currentUser?.role === 'superadmin';

  const loadEnterpriseData = useCallback(async () => {
    if (!currentUser || !isCompanyOrAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const res = await fetch('/api/company/opportunities', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setVerification(data.verification || null);
        setMyOpportunities(Array.isArray(data.opportunities) ? data.opportunities : []);
      }
    } catch {
      // Keep current state
    } finally {
      setLoading(false);
    }
  }, [currentUser, getIdToken, isCompanyOrAdmin]);

  useEffect(() => {
    loadEnterpriseData();
  }, [loadEnterpriseData]);

  const handleUploadVerificationDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) {
      setToast({ ok: false, text: 'Veuillez sélectionner votre justificatif (PDF ou image).' });
      return;
    }
    setUploadingDoc(true);
    setToast(null);
    try {
      const token = await getIdToken();
      if (!token) return;

      const fd = new FormData();
      fd.append('verificationDoc', docFile);
      fd.append('companyName', currentUser?.name || 'Entreprise');
      fd.append('phone', currentUser?.phone || '');
      fd.append('city', currentUser?.city || 'Douala');
      fd.append('sector', currentUser?.specialtyOrSector || 'Services & Commerce');
      fd.append('rccmNumber', rccmNumber.trim());

      const res = await fetch('/api/company-verification/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setToast({
          ok: false,
          text: data?.message || "Échec lors de l'envoi du document.",
        });
        return;
      }
      setDocFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setToast({
        ok: true,
        text: 'Document envoyé avec succès. Un administrateur va valider votre compte.',
      });
      await refreshProfile();
      await loadEnterpriseData();
    } catch {
      setToast({ ok: false, text: "Erreur réseau lors de l'envoi." });
    } finally {
      setUploadingDoc(false);
    }
  };

  const handlePreviewOwnDoc = async () => {
    if (!verification?.docUrl) return;
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch(verification.docUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setDocPreview({
        name: verification.docOriginalName,
        mimeType: verification.docMimeType || blob.type,
        url,
      });
    } catch {
      // Ignore preview failure
    }
  };

  const handlePublishOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.title.trim() || !formState.description.trim()) return;
    setIsPublishing(true);
    setToast(null);

    try {
      const token = await getIdToken();
      if (!token) {
        setToast({ ok: false, text: 'Veuillez vous reconnecter.' });
        return;
      }

      const payload = {
        ...formState,
        organization: verification?.companyName || currentUser?.name || 'Entreprise Partenaire',
        requirements: formState.requirements
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean),
      };

      const res = await fetch('/api/opportunities', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setToast({
          ok: false,
          text: data?.message || 'Publication refusée. Vérifiez la validation de votre compte.',
        });
        return;
      }

      try {
        await addDoc(collection(db, 'opportunities'), {
          ...data.opportunity,
          createdAt: new Date().toISOString(),
        });
      } catch {
        // Non-blocking Firestore sync
      }

      setToast({
        ok: true,
        text: 'Annonce publiée en ligne et diffusée aux candidats abonnés.',
      });

      setFormState({
        title: '',
        type: 'Emploi',
        contractType: 'CDI',
        sector: CAMEROON_SECTORS[0],
        location: currentUser?.city || 'Douala',
        deadline: '',
        salaryOrStipend: '',
        degreeRequired: 'Bac+3 / Licence',
        whatsAppContact: currentUser?.phone?.replace(/[^0-9]/g, '') || '237699001122',
        description: '',
        requirements: '',
      });

      await loadEnterpriseData();
    } catch {
      setToast({ ok: false, text: 'Erreur réseau lors de la publication.' });
    } finally {
      setIsPublishing(false);
    }
  };

  const handleToggleStatus = async (opp: OpportunityItem) => {
    const nextStatus = opp.status === 'paused' ? 'active' : 'paused';
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/company/opportunities/${encodeURIComponent(opp.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setMyOpportunities((prev) =>
        prev.map((item) => (item.id === opp.id ? { ...item, status: nextStatus } : item))
      );
    }
  };

  const handleDeleteOffer = async (oppId: string) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/company/opportunities/${encodeURIComponent(oppId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setMyOpportunities((prev) => prev.filter((item) => item.id !== oppId));
      setToast({ ok: true, text: 'Annonce supprimée.' });
    }
  };

  if (!currentUser || !isCompanyOrAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 neon-emerald-ring rounded-3xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border border-emerald-200">
            <Building2 className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900">
              Tableau de Bord Entreprise & Recruteur
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Connectez-vous ou inscrivez votre entreprise avec son justificatif officiel (RCCM,
              Patente, NIU) pour publier vos offres d'emploi directement sur Mboko Jobs.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={onOpenAuth}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn transition cursor-pointer"
            >
              Connexion / Inscription Entreprise
            </button>
            <button
              onClick={() => setActiveTab('home')}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Retour à l'accueil
            </button>
          </div>
        </div>
      </div>
    );
  }

  const effectiveStatus =
    currentUser.role === 'superadmin'
      ? 'approved'
      : verification?.status || currentUser.verificationStatus || 'unsubmitted';
  const canPublish = effectiveStatus === 'approved';
  const activeCount = myOpportunities.filter((o) => o.status !== 'paused').length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8"
    >
      {/* Top Header */}
      <div className="bg-white border border-slate-200 neon-emerald-ring rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] neon-emerald-line" />
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
            <span>Mboko Jobs</span>
            <span>/</span>
            <span className="text-emerald-700 font-bold">Espace Recruteur</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <Building2 className="w-7 h-7 text-emerald-600 shrink-0" />
            <span>{verification?.companyName || currentUser.name}</span>
          </h1>
          <p className="text-xs text-slate-500">
            Publiez vos offres d'emploi, gérez vos annonces actives et suivez le statut de validation de votre entreprise.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => setActiveTab('visibilite')}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 transition flex items-center gap-1.5 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-emerald-600" />
            <span>Mon Mini-Site Vitrine</span>
          </button>
          <button
            onClick={() => setActiveTab('annonces-concours')}
            className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 transition flex items-center gap-1.5 cursor-pointer"
          >
            <Briefcase className="w-4 h-4 text-emerald-600" />
            <span>Voir le portail public</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
              toast.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{toast.text}</span>
            </div>
            <button onClick={() => setToast(null)} className="cursor-pointer p-1">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Verification Status & KPI Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className={`lg:col-span-7 rounded-3xl p-5 sm:p-6 border space-y-4 ${
            effectiveStatus === 'approved'
              ? 'bg-white border-emerald-500/35 neon-emerald-ring'
              : effectiveStatus === 'rejected'
                ? 'bg-red-50/60 border-red-200'
                : 'bg-amber-50/60 border-amber-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  effectiveStatus === 'approved'
                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                    : effectiveStatus === 'rejected'
                      ? 'bg-red-100 text-red-600'
                      : 'bg-amber-100 text-amber-700'
                }`}
              >
                {effectiveStatus === 'approved' ? (
                  <ShieldCheck className="w-5 h-5" />
                ) : effectiveStatus === 'rejected' ? (
                  <XCircle className="w-5 h-5" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {effectiveStatus === 'approved' && 'Entreprise Vérifiée & Validée'}
                  {effectiveStatus === 'pending' && 'Validation Administrative en Cours'}
                  {effectiveStatus === 'rejected' && 'Justificatif Refusé — Action Requise'}
                  {effectiveStatus === 'unsubmitted' && 'Justificatif Entreprise Requis'}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {effectiveStatus === 'approved' &&
                    'Votre compte est validé. Vos offres publiées sont visibles immédiatement par les candidats au Cameroun.'}
                  {effectiveStatus === 'pending' &&
                    'Votre document est en cours de vérification par le Super Administrateur. Vous recevrez une notification dès validation.'}
                  {effectiveStatus === 'rejected' &&
                    (verification?.reviewNote ||
                      'Veuillez importer un document officiel lisible (RCCM, NIU ou Patente).')}
                  {effectiveStatus === 'unsubmitted' &&
                    'Importez un justificatif attestant l’existence légale de votre entreprise pour débloquer la publication.'}
                </p>
              </div>
            </div>

            {verification?.docOriginalName && (
              <button
                type="button"
                onClick={handlePreviewOwnDoc}
                className="px-3 py-2 bg-white border border-slate-200 hover:border-emerald-400 rounded-xl text-xs font-semibold text-slate-700 flex items-center gap-1.5 shrink-0 cursor-pointer self-start"
              >
                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                <span className="truncate max-w-[140px]">{verification.docOriginalName}</span>
              </button>
            )}
          </div>

          {(effectiveStatus === 'unsubmitted' || effectiveStatus === 'rejected') && (
            <form
              onSubmit={handleUploadVerificationDoc}
              className="pt-3 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  N° RCCM / NIU
                </label>
                <input
                  type="text"
                  value={rccmNumber}
                  onChange={(e) => setRccmNumber(e.target.value)}
                  placeholder="ex: RC/DLA/2023/B/..."
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Document officiel (PDF/Image) *
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full px-3 py-2 bg-white border border-dashed border-emerald-400 rounded-xl text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer truncate"
                >
                  {docFile ? (
                    <>
                      <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate">{docFile.name}</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Choisir un fichier</span>
                    </>
                  )}
                </button>
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={uploadingDoc}
                  className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
                >
                  {uploadingDoc ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Envoyer</span>
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-500">Total annonces</span>
            <p className="text-3xl font-bold text-slate-900 font-mono tabular-nums mt-2">
              {myOpportunities.length}
            </p>
            <span className="text-[11px] text-slate-500 mt-1">Créées sur votre compte</span>
          </div>

          <div className="bg-white border border-emerald-500/30 neon-emerald-ring rounded-3xl p-5 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-500">Annonces actives</span>
            <p className="text-3xl font-bold text-emerald-700 font-mono tabular-nums mt-2">
              {activeCount}
            </p>
            <span className="text-[11px] text-slate-500 mt-1">Visibles aux candidats</span>
          </div>
        </div>
      </div>

      {/* Main Workspace: Publish Form + Published Offers List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Publish Job Offer Form */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4 relative overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
              <PlusCircle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Publier une Annonce</h2>
              <p className="text-[11px] text-slate-500">
                Diffusée en direct sur le portail & en notification mobile
              </p>
            </div>
          </div>

          {!canPublish ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
              <Lock className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-slate-800">
                Publication verrouillée jusqu'à validation
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Dès que notre administration valide votre justificatif officiel, ce formulaire
                s'active automatiquement.
              </p>
            </div>
          ) : (
            <form onSubmit={handlePublishOffer} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Intitulé du poste *
                </label>
                <input
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  placeholder="ex: Responsable Commercial B2B"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Type d'offre
                  </label>
                  <select
                    value={formState.type}
                    onChange={(e) =>
                      setFormState({ ...formState, type: e.target.value as 'Emploi' | 'Stage' })
                    }
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
                  >
                    <option value="Emploi">Emploi</option>
                    <option value="Stage">Stage</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Type de contrat
                  </label>
                  <select
                    value={formState.contractType}
                    onChange={(e) => setFormState({ ...formState, contractType: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
                  >
                    {CAMEROON_CONTRACT_TYPES.map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Secteur d'activité
                  </label>
                  <select
                    value={formState.sector}
                    onChange={(e) => setFormState({ ...formState, sector: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
                  >
                    {CAMEROON_SECTORS.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ville</label>
                  <select
                    value={formState.location}
                    onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
                  >
                    {CAMEROON_CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Rémunération
                  </label>
                  <input
                    type="text"
                    value={formState.salaryOrStipend}
                    onChange={(e) =>
                      setFormState({ ...formState, salaryOrStipend: e.target.value })
                    }
                    placeholder="ex: 250 000 FCFA"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Date limite
                  </label>
                  <input
                    type="text"
                    value={formState.deadline}
                    onChange={(e) => setFormState({ ...formState, deadline: e.target.value })}
                    placeholder="ex: 30 Septembre"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description du poste & missions *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  placeholder="Décrivez les responsabilités et le profil recherché..."
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Prérequis (un par ligne)
                </label>
                <textarea
                  rows={2}
                  value={formState.requirements}
                  onChange={(e) => setFormState({ ...formState, requirements: e.target.value })}
                  placeholder="ex: Licence en Commerce&#10;Expérience 2 ans minimum"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isPublishing}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isPublishing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PlusCircle className="w-4 h-4" />
                )}
                <span>Publier l'annonce</span>
              </button>
            </form>
          )}
        </section>

        {/* Company's Published Announcements */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Mes Annonces Publiées</h2>
              <p className="text-[11px] text-slate-500">
                Mettez en pause ou supprimez vos offres en un clic
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 tabular-nums">
              {myOpportunities.length} annonce(s)
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-24 bg-slate-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : myOpportunities.length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl">
              <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                Aucune annonce publiée pour le moment
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Utilisez le formulaire ci-contre pour publier votre première offre d'emploi ou de stage.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myOpportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:border-emerald-400/50 transition space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{opp.title}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            opp.status === 'paused'
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {opp.status === 'paused' ? 'En pause' : 'En ligne'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span className="font-semibold text-emerald-700">
                          {opp.contractType || opp.type}
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {opp.location}
                        </span>
                        {opp.sector && (
                          <>
                            <span>·</span>
                            <span>{opp.sector}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <span className="text-[11px] text-slate-400 font-mono shrink-0">
                      Limite : {opp.deadline}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2">{opp.description}</p>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(opp)}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      {opp.status === 'paused' ? (
                        <>
                          <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Réactiver</span>
                        </>
                      ) : (
                        <>
                          <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Mettre en pause</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteOffer(opp.id)}
                      className="px-3 py-1.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Document Preview Modal */}
      <AnimatePresence>
        {docPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-3xl max-w-2xl w-full p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <p className="text-sm font-bold text-slate-900 truncate">{docPreview.name}</p>
                <button
                  onClick={() => {
                    URL.revokeObjectURL(docPreview.url);
                    setDocPreview(null);
                  }}
                  className="p-1.5 rounded-xl bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-slate-100 rounded-2xl overflow-hidden flex items-center justify-center min-h-[300px] max-h-[70vh]">
                {docPreview.mimeType.includes('pdf') ? (
                  <iframe src={docPreview.url} title={docPreview.name} className="w-full h-[65vh]" />
                ) : (
                  <img
                    src={docPreview.url}
                    alt={docPreview.name}
                    className="max-w-full max-h-[65vh] object-contain"
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
