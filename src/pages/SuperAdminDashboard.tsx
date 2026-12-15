import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Search,
  RefreshCw,
  Eye,
  Download,
  BellRing,
  Send,
  Users,
  Briefcase,
  X,
  AlertCircle,
  Loader2,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SectorTrendsChart } from '../components/SectorTrendsChart';
import type { CompanyVerificationRecord, VerificationStatus } from '../types';

interface SuperAdminDashboardProps {
  setActiveTab: (tab: string) => void;
  onOpenAuth: () => void;
}

interface AdminMetrics {
  totalCompanies: number;
  pendingCompanies: number;
  approvedCompanies: number;
  rejectedCompanies: number;
  totalOpportunities: number;
  totalApplications: number;
  pushSubscribers: number;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  setActiveTab,
  onOpenAuth,
}) => {
  const { currentUser, getIdToken } = useAuth();
  const [companies, setCompanies] = useState<CompanyVerificationRecord[]>([]);
  const [metrics, setMetrics] = useState<AdminMetrics>({
    totalCompanies: 0,
    pendingCompanies: 0,
    approvedCompanies: 0,
    rejectedCompanies: 0,
    totalOpportunities: 0,
    totalApplications: 0,
    pushSubscribers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoadingUid, setActionLoadingUid] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Document viewer modal
  const [docModal, setDocModal] = useState<{
    companyName: string;
    docName: string;
    mimeType: string;
    blobUrl: string;
  } | null>(null);
  const [docLoadingUid, setDocLoadingUid] = useState<string | null>(null);

  // Reject reason modal
  const [rejectTarget, setRejectTarget] = useState<CompanyVerificationRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Push broadcast composer
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastCategory, setBroadcastCategory] = useState<
    'Annonce Emploi' | 'Concours' | 'Événement RH' | 'Alerte'
  >('Annonce Emploi');
  const [broadcastSummary, setBroadcastSummary] = useState('');
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  const isSuperAdmin = currentUser?.role === 'superadmin';

  const loadCompanies = useCallback(async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const token = await getIdToken();
      if (!token) {
        setErrorMsg('Session expirée. Veuillez vous reconnecter.');
        setLoading(false);
        return;
      }

      const res = await fetch('/api/superadmin/companies', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setErrorMsg(
          data?.message || "Impossible de charger la liste des entreprises."
        );
        return;
      }
      setCompanies(Array.isArray(data.companies) ? data.companies : []);
      if (data.metrics) setMetrics(data.metrics);
    } catch {
      setErrorMsg('Erreur réseau lors du chargement du tableau de bord.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken, isSuperAdmin]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const handlePreviewDocument = async (company: CompanyVerificationRecord) => {
    setDocLoadingUid(company.uid);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch(company.docUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setToastMsg({ ok: false, text: "Impossible d'ouvrir le document justificatif." });
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      setDocModal({
        companyName: company.companyName,
        docName: company.docOriginalName,
        mimeType: company.docMimeType || blob.type,
        blobUrl,
      });
    } catch {
      setToastMsg({ ok: false, text: 'Erreur lors du téléchargement du justificatif.' });
    } finally {
      setDocLoadingUid(null);
    }
  };

  const closeDocModal = () => {
    if (docModal?.blobUrl) {
      URL.revokeObjectURL(docModal.blobUrl);
    }
    setDocModal(null);
  };

  const handleValidateCompany = async (
    company: CompanyVerificationRecord,
    action: 'approve' | 'reject',
    note?: string
  ) => {
    setActionLoadingUid(company.uid);
    setToastMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;

      const res = await fetch(`/api/superadmin/companies/${encodeURIComponent(company.uid)}/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, note }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setToastMsg({
          ok: false,
          text: data?.message || "Erreur lors de la mise à jour du statut.",
        });
        return;
      }

      setToastMsg({ ok: true, text: data.message });
      setRejectTarget(null);
      setRejectReason('');
      await loadCompanies();
    } catch {
      setToastMsg({ ok: false, text: 'Erreur réseau lors de la validation.' });
    } finally {
      setActionLoadingUid(null);
    }
  };

  const handleBroadcastPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastSummary.trim()) return;
    setIsBroadcasting(true);
    setToastMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/notifications/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: broadcastTitle.trim(),
          category: broadcastCategory,
          summary: broadcastSummary.trim(),
          linkUrl: '/#/annonces-concours',
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setToastMsg({
          ok: false,
          text: data?.message || 'Erreur lors de la diffusion.',
        });
        return;
      }

      setToastMsg({
        ok: true,
        text: `Alerte diffusée (${data.pushSentCount || 0} notification(s) push mobile envoyée(s)).`,
      });
      setBroadcastTitle('');
      setBroadcastSummary('');
    } catch {
      setToastMsg({ ok: false, text: 'Erreur réseau lors de la diffusion.' });
    } finally {
      setIsBroadcasting(false);
    }
  };

  if (!currentUser || !isSuperAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 neon-emerald-ring rounded-3xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto border border-slate-200">
            <Lock className="w-7 h-7 text-emerald-600" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900">
              Espace Super Administrateur Protégé
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Cet espace est exclusivement réservé à l'administration vérifiée de Mboko Jobs pour
              valider les entreprises et superviser la plateforme.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={onOpenAuth}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn transition cursor-pointer"
            >
              Connexion Administrateur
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

  const filteredCompanies = companies.filter((c) => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        c.companyName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        (c.rccmNumber || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8"
    >
      {/* Top Breadcrumb & Header */}
      <div className="bg-white border border-slate-200 neon-emerald-ring rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] neon-emerald-line" />
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
            <span>Mboko Jobs</span>
            <span>/</span>
            <span className="text-emerald-700 font-bold">Administration Centrale</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-emerald-600 shrink-0" />
            <span>Tableau de Bord Super Administrateur</span>
          </h1>
          <p className="text-xs text-slate-500">
            Examinez les justificatifs officiels des entreprises, approuvez les comptes recruteurs et
            diffusez des alertes instantanées.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={loadCompanies}
            disabled={loading}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 transition flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-emerald-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Status Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
              toastMsg.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {toastMsg.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{toastMsg.text}</span>
            </div>
            <button onClick={() => setToastMsg(null)} className="cursor-pointer p-1">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>En attente</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.pendingCompanies}
          </p>
          <p className="text-[11px] text-slate-500">Dossiers à vérifier</p>
        </div>

        <div className="bg-white border border-emerald-500/30 neon-emerald-ring rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Entreprises validées</span>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-700 font-mono tabular-nums">
            {metrics.approvedCompanies}
          </p>
          <p className="text-[11px] text-slate-500">Autorisées à publier</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Offres publiées</span>
            <Briefcase className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.totalOpportunities}
          </p>
          <p className="text-[11px] text-slate-500">Annonces en ligne</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Alertes Mobile</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.pushSubscribers}
          </p>
          <p className="text-[11px] text-slate-500">Appareils abonnés Push</p>
        </div>
      </div>

      {/* Main Content Split: Companies Verification + Push Broadcaster */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Company Verification Queue */}
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Validation des Inscriptions Entreprises
              </h2>
              <p className="text-xs text-slate-500">
                Vérifiez les attestations légales (RCCM, NIU, Patente) avant d'activer la publication.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une PME, ville..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          {/* Segmented Status Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'pending', label: `En attente (${metrics.pendingCompanies})` },
                { id: 'approved', label: `Validées (${metrics.approvedCompanies})` },
                { id: 'rejected', label: `Refusées (${metrics.rejectedCompanies})` },
                { id: 'all', label: `Toutes (${metrics.totalCompanies})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer tabular-nums ${
                  statusFilter === tab.id
                    ? 'bg-emerald-600 text-white neon-emerald-btn'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {loading ? (
            <div className="space-y-3 py-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 bg-slate-100 rounded-2xl animate-pulse"
                />
              ))}
            </div>
          ) : filteredCompanies.length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                Aucun dossier entreprise dans cette catégorie
              </p>
              <p className="text-xs text-slate-500">
                Les nouvelles entreprises qui importent leur justificatif apparaîtront ici en temps réel.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCompanies.map((company) => (
                <div
                  key={company.uid}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-400/60 bg-slate-50/50 transition space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          {company.companyName}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            company.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : company.status === 'rejected'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {company.status === 'approved'
                            ? 'Validée'
                            : company.status === 'rejected'
                              ? 'Refusée'
                              : 'En attente'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 font-medium break-all">
                        {company.email} · {company.phone || 'Sans téléphone'}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span>{company.city}</span>
                        <span>·</span>
                        <span>{company.sector}</span>
                        {company.rccmNumber && (
                          <>
                            <span>·</span>
                            <span className="font-mono text-slate-700">
                              RCCM/NIU: {company.rccmNumber}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 font-mono shrink-0 tabular-nums">
                      {new Date(company.submittedAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                  </div>

                  {company.reviewNote && (
                    <p className="text-[11px] text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
                      <strong>Note admin :</strong> {company.reviewNote}
                    </p>
                  )}

                  {/* Actions Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => handlePreviewDocument(company)}
                      disabled={docLoadingUid === company.uid}
                      className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      {docLoadingUid === company.uid ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                      ) : (
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      <span className="truncate max-w-[180px]">
                        Justificatif : {company.docOriginalName}
                      </span>
                    </button>

                    <div className="flex items-center gap-2">
                      {company.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleValidateCompany(company, 'approve')}
                          disabled={actionLoadingUid === company.uid}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Valider l'entreprise</span>
                        </button>
                      )}

                      {company.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTarget(company);
                            setRejectReason('');
                          }}
                          disabled={actionLoadingUid === company.uid}
                          className="px-3.5 py-2 bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Refuser</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Panel: Push & Notification Broadcaster */}
        <section className="xl:col-span-4 bg-white border border-slate-200 neon-emerald-ring rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Diffusion Alerte Mobile
              </h2>
              <p className="text-[11px] text-slate-500">
                Envoie une notification système même hors application
              </p>
            </div>
          </div>

          <form onSubmit={handleBroadcastPush} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Catégorie
              </label>
              <select
                value={broadcastCategory}
                onChange={(e) => setBroadcastCategory(e.target.value as any)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
              >
                <option value="Annonce Emploi">Annonce Emploi</option>
                <option value="Concours">Concours Public</option>
                <option value="Événement RH">Événement RH</option>
                <option value="Alerte">Alerte Officielle</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Titre de l'alerte *
              </label>
              <input
                type="text"
                required
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                placeholder="ex: Ouverture Concours ENAM 2026"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Message court *
              </label>
              <textarea
                rows={3}
                required
                value={broadcastSummary}
                onChange={(e) => setBroadcastSummary(e.target.value)}
                placeholder="Résumé clair qui apparaîtra dans la barre de notification..."
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isBroadcasting}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isBroadcasting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Diffuser aux utilisateurs</span>
            </button>
          </form>
        </section>
      </div>

      {/* Cameroon Sector Hiring Trends Analytics */}
      <SectorTrendsChart
        compact
        onSelectSector={() => setActiveTab('annonces-concours')}
      />

      {/* Authenticated Document Preview Modal */}
      <AnimatePresence>
        {docModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white border border-emerald-500/30 rounded-3xl max-w-3xl w-full p-5 sm:p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    Justificatif : {docModal.companyName}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">{docModal.docName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={docModal.blobUrl}
                    download={docModal.docName}
                    className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Télécharger</span>
                  </a>
                  <button
                    onClick={closeDocModal}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                    aria-label="Fermer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 flex items-center justify-center min-h-[360px] max-h-[70vh]">
                {docModal.mimeType.includes('pdf') ? (
                  <iframe
                    src={docModal.blobUrl}
                    title={docModal.docName}
                    className="w-full h-[65vh]"
                  />
                ) : (
                  <img
                    src={docModal.blobUrl}
                    alt={docModal.docName}
                    className="max-w-full max-h-[65vh] object-contain"
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reject Reason Modal */}
      <AnimatePresence>
        {rejectTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Refuser le dossier : {rejectTarget.companyName}
                </h3>
                <button
                  onClick={() => setRejectTarget(null)}
                  className="p-1.5 rounded-lg bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600">
                Indiquez le motif afin que l'entreprise puisse importer un document valide.
              </p>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="ex: Le document RCCM est illisible ou expiré. Merci d'importer une copie nette."
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-red-500"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => handleValidateCompany(rejectTarget, 'reject', rejectReason)}
                  disabled={actionLoadingUid === rejectTarget.uid}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-60"
                >
                  Confirmer le refus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
