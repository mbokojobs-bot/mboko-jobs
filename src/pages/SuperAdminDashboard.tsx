import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  XCircle,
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
  UserCheck,
  Phone,
  MapPin,
  Mail,
  Calendar,
  ArrowUpDown,
  Smartphone,
  FileSpreadsheet,
  PlusCircle,
  Megaphone,
  PauseCircle,
  PlayCircle,
  Trash2,
  Award,
  RotateCcw,
  Activity,
} from 'lucide-react';
import { useAuth, type UserProfile } from '../context/AuthContext';
import { SectorTrendsChart } from '../components/SectorTrendsChart';
import { WebPushDiagnosticsPanel } from '../components/WebPushDiagnosticsPanel';
import {
  exportAccountsToPdf,
  exportSingleAccountToPdf,
  formatFrenchDateTime,
} from '../lib/exportAccountsPdf';
import { exportDashboardStatsToCsv } from '../lib/exportStatsCsv';
import {
  getCurrentPushStatus,
  getCurrentBrowserPushSubscription,
  subscribeToSystemPush,
  showInstantLocalNotification,
  type PushStatus,
} from '../lib/pushNotifications';
import {
  CAMEROON_CONTRACT_TYPES,
  CAMEROON_SECTORS,
  CAMEROON_CITIES,
} from '../data/searchConstants';
import type { CompanyVerificationRecord, OpportunityItem, VerificationStatus } from '../types';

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

function getRelativeActivityLabel(iso?: string): string {
  if (!iso) return 'Nouveau';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'En ligne';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 15) return 'Actif maintenant';
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Hier';
  if (days < 30) return `Il y a ${days} jours`;
  const months = Math.floor(days / 30);
  return `Il y a ${months} mois`;
}

function formatWhatsAppHref(phone?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}`;
}

function toInputDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  setActiveTab,
  onOpenAuth,
}) => {
  const { currentUser, getIdToken } = useAuth();
  const [activeSection, setActiveSection] = useState<
    'accounts' | 'opportunities' | 'verifications' | 'push-diagnostics'
  >('accounts');

  // Registered accounts state + Date Range Filter
  const [accounts, setAccounts] = useState<UserProfile[]>([]);
  const [accountRoleFilter, setAccountRoleFilter] = useState<'all' | 'candidat' | 'entreprise'>(
    'all'
  );
  const [accountSort, setAccountSort] = useState<'lastLogin' | 'createdAt' | 'name'>('lastLogin');
  const [accountSearch, setAccountSearch] = useState('');
  const [dateFilterField, setDateFilterField] = useState<'createdAt' | 'lastLoginAt'>('createdAt');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Company verification dossiers state
  const [companies, setCompanies] = useState<CompanyVerificationRecord[]>([]);

  // Published opportunities management state
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [oppSearch, setOppSearch] = useState('');
  const [oppTypeFilter, setOppTypeFilter] = useState<
    'Tous' | 'Emploi' | 'Stage' | 'Concours' | 'Bourse'
  >('Tous');
  const [isPublishingOpp, setIsPublishingOpp] = useState(false);
  const [oppActionId, setOppActionId] = useState<string | null>(null);
  const [oppForm, setOppForm] = useState({
    type: 'Emploi' as 'Emploi' | 'Stage' | 'Concours' | 'Bourse',
    title: '',
    organization: 'Mboko Jobs Cameroun',
    location: 'Yaoundé',
    sector: CAMEROON_SECTORS[0] as string,
    contractType: 'CDI',
    salaryOrStipend: '',
    degreeRequired: 'Licence / Master',
    deadline: '',
    whatsAppContact: '237699001122',
    description: '',
    requirements: '',
    sendPush: true,
  });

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

  // Device push diagnostic state for Super Admin
  const [adminPushStatus, setAdminPushStatus] = useState<PushStatus>('default');
  const [adminPushBusy, setAdminPushBusy] = useState(false);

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

  useEffect(() => {
    getCurrentPushStatus().then(setAdminPushStatus);
  }, []);

  const loadDashboardData = useCallback(async () => {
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

      const headers = { Authorization: `Bearer ${token}` };

      const [accountsRes, companiesRes, oppsRes] = await Promise.all([
        fetch('/api/superadmin/accounts', { headers })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch('/api/superadmin/companies', { headers })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch('/api/superadmin/opportunities', { headers })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      const loadedAccounts: UserProfile[] =
        accountsRes?.success && Array.isArray(accountsRes.accounts) ? accountsRes.accounts : [];

      const companyMap = new Map<string, CompanyVerificationRecord>();
      if (companiesRes?.success && Array.isArray(companiesRes.companies)) {
        for (const comp of companiesRes.companies as CompanyVerificationRecord[]) {
          if (comp?.uid) companyMap.set(comp.uid, comp);
        }
      }

      // Ensure every registered enterprise also appears in the verification queue
      for (const acc of loadedAccounts) {
        if (acc.role === 'entreprise' && !companyMap.has(acc.id)) {
          const st: VerificationStatus =
            acc.verificationStatus === 'approved' || acc.verificationStatus === 'rejected'
              ? acc.verificationStatus
              : 'pending';
          companyMap.set(acc.id, {
            id: acc.id,
            uid: acc.id,
            companyName: acc.name,
            email: acc.email,
            phone: acc.phone,
            city: acc.city,
            sector: acc.specialtyOrSector || 'Non renseigné',
            rccmNumber: acc.rccmNumber || '',
            docFilename: acc.verificationDocName || '',
            docOriginalName: acc.verificationDocName || 'Non importé',
            docMimeType: 'application/pdf',
            docUrl: acc.verificationDocUrl || '',
            status: st,
            reviewNote: acc.verificationNote || '',
            submittedAt: acc.createdAt || new Date().toISOString(),
          });
        }
      }

      const mergedCompanies = Array.from(companyMap.values()).sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );

      const loadedOpps: OpportunityItem[] =
        oppsRes?.success && Array.isArray(oppsRes.opportunities) ? oppsRes.opportunities : [];

      setAccounts(loadedAccounts);
      setCompanies(mergedCompanies);
      setOpportunities(loadedOpps);

      const pendingCompanies = mergedCompanies.filter((c) => c.status === 'pending').length;
      const approvedCompanies = mergedCompanies.filter((c) => c.status === 'approved').length;
      const rejectedCompanies = mergedCompanies.filter((c) => c.status === 'rejected').length;

      setMetrics({
        totalCompanies: mergedCompanies.length,
        pendingCompanies,
        approvedCompanies,
        rejectedCompanies,
        totalOpportunities: Math.max(
          loadedOpps.length,
          companiesRes?.metrics?.totalOpportunities || 0
        ),
        totalApplications: companiesRes?.metrics?.totalApplications || 0,
        pushSubscribers: companiesRes?.metrics?.pushSubscribers || 0,
      });

      if (!accountsRes?.success && !companiesRes?.success) {
        setErrorMsg(
          'Connexion temporairement interrompue avec Supabase. Cliquez sur Actualiser pour recharger les données.'
        );
      }
    } catch {
      setErrorMsg('Erreur lors du chargement du tableau de bord. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken, isSuperAdmin]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Registered member counts (excluding superadmin)
  const memberAccounts = useMemo(
    () => accounts.filter((a) => a.role !== 'superadmin'),
    [accounts]
  );

  const candidateCount = useMemo(
    () => memberAccounts.filter((a) => a.role === 'candidat').length,
    [memberAccounts]
  );

  const enterpriseAccountCount = useMemo(
    () => memberAccounts.filter((a) => a.role === 'entreprise').length,
    [memberAccounts]
  );

  const applyDatePreset = (preset: 'all' | 'today' | '7d' | '30d') => {
    if (preset === 'all') {
      setDateFrom('');
      setDateTo('');
      return;
    }
    const today = new Date();
    const endStr = toInputDateString(today);
    const start = new Date(today);
    if (preset === '7d') {
      start.setDate(start.getDate() - 6);
    } else if (preset === '30d') {
      start.setDate(start.getDate() - 29);
    }
    setDateFrom(toInputDateString(start));
    setDateTo(endStr);
  };

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    const filtered = memberAccounts.filter((acc) => {
      if (accountRoleFilter !== 'all' && acc.role !== accountRoleFilter) {
        return false;
      }

      if (fromTime !== null || toTime !== null) {
        const rawDate =
          dateFilterField === 'lastLoginAt'
            ? acc.lastLoginAt || acc.createdAt
            : acc.createdAt || acc.lastLoginAt;
        if (!rawDate) return false;
        const ts = new Date(rawDate).getTime();
        if (Number.isNaN(ts)) return false;
        if (fromTime !== null && ts < fromTime) return false;
        if (toTime !== null && ts > toTime) return false;
      }

      if (!q) return true;
      return (
        (acc.name || '').toLowerCase().includes(q) ||
        (acc.email || '').toLowerCase().includes(q) ||
        (acc.phone || '').toLowerCase().includes(q) ||
        (acc.city || '').toLowerCase().includes(q) ||
        (acc.specialtyOrSector || '').toLowerCase().includes(q) ||
        (acc.rccmNumber || '').toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (accountSort === 'name') {
        return (a.name || '').localeCompare(b.name || '', 'fr');
      }
      if (accountSort === 'createdAt') {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      }
      const ta = new Date(a.lastLoginAt || a.createdAt || 0).getTime();
      const tb = new Date(b.lastLoginAt || b.createdAt || 0).getTime();
      return tb - ta;
    });
  }, [memberAccounts, accountRoleFilter, accountSearch, accountSort, dateFilterField, dateFrom, dateTo]);

  const filteredOpportunities = useMemo(() => {
    const q = oppSearch.trim().toLowerCase();
    return opportunities.filter((opp) => {
      if (oppTypeFilter !== 'Tous' && opp.type !== oppTypeFilter) return false;
      if (!q) return true;
      return (
        (opp.title || '').toLowerCase().includes(q) ||
        (opp.organization || '').toLowerCase().includes(q) ||
        (opp.location || '').toLowerCase().includes(q) ||
        (opp.sector || '').toLowerCase().includes(q)
      );
    });
  }, [opportunities, oppSearch, oppTypeFilter]);

  const handleExportPdf = () => {
    if (filteredAccounts.length === 0) {
      setToastMsg({ ok: false, text: 'Aucun compte à exporter dans ce filtre.' });
      return;
    }
    const dateRangeNote =
      dateFrom || dateTo ? `Période: ${dateFrom || '...'} → ${dateTo || '...'}` : '';
    const combinedQuery = [accountSearch.trim(), dateRangeNote].filter(Boolean).join(' | ');
    exportAccountsToPdf({
      accounts: filteredAccounts,
      filterType: accountRoleFilter,
      searchQuery: combinedQuery,
    });
    setToastMsg({
      ok: true,
      text: `PDF téléchargé avec succès (${filteredAccounts.length} compte(s)).`,
    });
  };

  const handleExportStatsCsv = () => {
    exportDashboardStatsToCsv({
      allAccounts: memberAccounts,
      filteredAccounts,
      opportunities,
      metrics,
      roleFilter: accountRoleFilter,
      dateField: dateFilterField,
      dateFrom,
      dateTo,
      searchQuery: accountSearch,
    });
    setToastMsg({
      ok: true,
      text: `Export CSV global téléchargé (${filteredAccounts.length} compte(s) + statistiques complètes).`,
    });
  };

  const handlePublishOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppForm.title.trim() || !oppForm.organization.trim() || !oppForm.description.trim()) {
      setToastMsg({
        ok: false,
        text: 'Veuillez remplir le titre, l’organisme/entreprise et la description.',
      });
      return;
    }

    setIsPublishingOpp(true);
    setToastMsg(null);
    try {
      const token = await getIdToken();
      if (!token) {
        setToastMsg({ ok: false, text: 'Session expirée. Veuillez vous reconnecter.' });
        return;
      }

      const res = await fetch('/api/opportunities', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: oppForm.title.trim(),
          organization: oppForm.organization.trim(),
          type: oppForm.type,
          sector: oppForm.sector,
          location: oppForm.location,
          contractType: oppForm.contractType,
          salaryOrStipend: oppForm.salaryOrStipend.trim() || 'Selon profil',
          degreeRequired: oppForm.degreeRequired.trim() || 'Non spécifié',
          deadline: oppForm.deadline.trim() || 'Ouvert',
          whatsAppContact: oppForm.whatsAppContact.trim() || '237699001122',
          description: oppForm.description.trim(),
          requirements: oppForm.requirements
            .split('\n')
            .map((r) => r.trim())
            .filter(Boolean),
          sendPush: oppForm.sendPush,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setToastMsg({
          ok: false,
          text: data?.message || "Erreur lors de la publication de l'opportunité.",
        });
        return;
      }

      if (oppForm.sendPush) {
        showInstantLocalNotification(
          `Nouvelle offre (${oppForm.type}) : ${oppForm.title.trim()}`,
          `${oppForm.organization.trim()} · ${oppForm.location}`,
          '/#/annonces-concours'
        ).catch(() => {});
      }

      setToastMsg({
        ok: true,
        text: `${oppForm.type} « ${oppForm.title.trim()} » publié en ligne sur Mboko Jobs !${
          data.pushSentCount ? ` (${data.pushSentCount} alerte(s) Push envoyée(s))` : ''
        }`,
      });

      setOppForm((prev) => ({
        ...prev,
        title: '',
        salaryOrStipend: '',
        deadline: '',
        description: '',
        requirements: '',
      }));

      await loadDashboardData();
    } catch {
      setToastMsg({ ok: false, text: 'Erreur réseau lors de la publication.' });
    } finally {
      setIsPublishingOpp(false);
    }
  };

  const handleToggleOpportunityStatus = async (opp: OpportunityItem) => {
    setOppActionId(opp.id);
    try {
      const token = await getIdToken();
      if (!token) return;
      const nextStatus = opp.status === 'paused' ? 'active' : 'paused';
      const res = await fetch(`/api/company/opportunities/${encodeURIComponent(opp.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setToastMsg({
          ok: true,
          text:
            nextStatus === 'paused'
              ? `Annonce « ${opp.title} » mise en pause.`
              : `Annonce « ${opp.title} » réactivée en ligne.`,
        });
        await loadDashboardData();
      }
    } finally {
      setOppActionId(null);
    }
  };

  const handleDeleteOpportunity = async (opp: OpportunityItem) => {
    setOppActionId(opp.id);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch(`/api/company/opportunities/${encodeURIComponent(opp.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setToastMsg({ ok: true, text: `Annonce « ${opp.title} » supprimée définitivement.` });
        await loadDashboardData();
      }
    } finally {
      setOppActionId(null);
    }
  };

  const handlePreviewDocument = async (company: CompanyVerificationRecord) => {
    if (!company.docUrl) {
      setToastMsg({ ok: false, text: 'Aucun document justificatif attaché pour cette entreprise.' });
      return;
    }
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
        mimeType: company.docMimeType || blob.type || 'application/pdf',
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
    note = ''
  ) => {
    setActionLoadingUid(company.uid);
    setToastMsg(null);
    try {
      const token = await getIdToken();
      if (!token) {
        setToastMsg({ ok: false, text: 'Session expirée. Veuillez vous reconnecter.' });
        return;
      }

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
          text: data?.message || 'Erreur lors de la validation du dossier entreprise.',
        });
        return;
      }

      setToastMsg({
        ok: true,
        text:
          action === 'approve'
            ? `${company.companyName} a été validée avec succès.`
            : `${company.companyName} a été refusée.`,
      });
      setRejectTarget(null);
      setRejectReason('');
      await loadDashboardData();
    } catch {
      setToastMsg({ ok: false, text: 'Erreur lors de la validation du dossier entreprise.' });
    } finally {
      setActionLoadingUid(null);
    }
  };

  const handleActivateAdminPush = async () => {
    setAdminPushBusy(true);
    try {
      const token = await getIdToken();
      const res = await subscribeToSystemPush({
        idToken: token,
        role: 'superadmin',
        userUid: currentUser?.id || null,
        userEmail: currentUser?.email || null,
      });
      setAdminPushStatus(res.status);
      setToastMsg({ ok: res.ok, text: res.message });
      if (res.ok) {
        await loadDashboardData();
      }
    } finally {
      setAdminPushBusy(false);
    }
  };

  const handleTestAdminPush = async () => {
    setAdminPushBusy(true);
    try {
      const token = await getIdToken();
      const sub = await getCurrentBrowserPushSubscription();
      let backendSent = 0;

      if (token) {
        const res = await fetch('/api/push/test', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ subscription: sub }),
        }).catch(() => null);
        const data = res ? await res.json().catch(() => null) : null;
        if (res?.ok && data?.sent > 0) {
          backendSent = data.sent;
        }
      }

      if (backendSent > 0) {
        setToastMsg({
          ok: true,
          text: 'Notification Push envoyée par le serveur ! Vérifiez la barre de notifications de votre appareil.',
        });
      } else {
        const shown = await showInstantLocalNotification(
          'Mboko Jobs — Test Notification Push',
          'Vos notifications système fonctionnent correctement sur cet appareil !',
          '/#/dashboard-superadmin'
        );
        setToastMsg({
          ok: shown,
          text: shown
            ? 'Notification de test affichée avec succès sur votre appareil.'
            : 'Cliquez d’abord sur « Activer Push » et autorisez les notifications dans votre navigateur.',
        });
      }
    } finally {
      setAdminPushBusy(false);
    }
  };

  const handleBroadcastPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastSummary.trim()) return;
    setIsBroadcasting(true);
    setToastMsg(null);

    try {
      const token = await getIdToken();
      let pushSentCount = 0;

      if (token) {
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
        }).catch(() => null);
        const data = res ? await res.json().catch(() => null) : null;
        if (res?.ok && data?.success) {
          pushSentCount = data.pushSentCount || 0;
        }
      }

      await showInstantLocalNotification(
        `${broadcastCategory} — ${broadcastTitle.trim()}`,
        broadcastSummary.trim(),
        '/#/annonces-concours'
      );

      setToastMsg({
        ok: true,
        text: `Alerte diffusée en temps réel (${pushSentCount} notification(s) Push arrière-plan + diffusion directe aux utilisateurs actifs).`,
      });
      setBroadcastTitle('');
      setBroadcastSummary('');
    } catch {
      setToastMsg({ ok: false, text: 'Erreur lors de la diffusion de la notification.' });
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
              gérer les comptes inscrits, publier les offres & concours, valider les entreprises et
              diffuser les alertes.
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
        (c.sector || '').toLowerCase().includes(q) ||
        (c.rccmNumber || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const hasDateFilter = Boolean(dateFrom || dateTo);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7"
    >
      {/* Top Breadcrumb & Header */}
      <div className="bg-white border border-slate-200 neon-emerald-ring rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] neon-emerald-line" />
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
            <span>Mboko Jobs</span>
            <span>/</span>
            <span className="text-emerald-700 font-bold">Administration Centrale · Supabase</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-emerald-600 shrink-0" />
            <span>Tableau de Bord Super Administrateur</span>
          </h1>
          <p className="text-xs text-slate-500">
            Pilotez les comptes inscrits, publiez vos offres & concours, exportez vos statistiques
            CSV/PDF, validez les entreprises et diffusez vos notifications Push.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportStatsCsv}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Exporter Stats CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn transition flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Télécharger PDF</span>
          </button>
          <button
            type="button"
            onClick={loadDashboardData}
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
        <div className="bg-white border border-emerald-500/30 neon-emerald-ring rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Comptes Inscrits</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {memberAccounts.length}
          </p>
          <p className="text-[11px] text-slate-500">
            {candidateCount} Candidat(s) · {enterpriseAccountCount} Entreprise(s)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Dossiers Entreprises</span>
            <Building2 className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-700 font-mono tabular-nums">
            {metrics.approvedCompanies}
            <span className="text-sm font-semibold text-amber-600 ml-1.5">
              ({metrics.pendingCompanies} en attente)
            </span>
          </p>
          <p className="text-[11px] text-slate-500">Validées / en cours de revue</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Offres & Concours</span>
            <Briefcase className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.totalOpportunities}
          </p>
          <p className="text-[11px] text-slate-500">Annonces publiées en ligne</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Alertes Push Mobile</span>
            <BellRing className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.pushSubscribers}
          </p>
          <p className="text-[11px] text-slate-500">Appareils abonnés Push</p>
        </div>
      </div>

      {/* Section Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 p-2 rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => setActiveSection('accounts')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
            activeSection === 'accounts'
              ? 'bg-emerald-600 text-white neon-emerald-btn'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Comptes Inscrits ({memberAccounts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('opportunities')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
            activeSection === 'opportunities'
              ? 'bg-emerald-600 text-white neon-emerald-btn'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          <span>Publier Offres & Concours ({opportunities.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('verifications')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
            activeSection === 'verifications'
              ? 'bg-emerald-600 text-white neon-emerald-btn'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Validation Entreprises ({metrics.pendingCompanies} en attente)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('push-diagnostics')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
            activeSection === 'push-diagnostics'
              ? 'bg-emerald-600 text-white neon-emerald-btn'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Diagnostic Push ({metrics.pushSubscribers})</span>
        </button>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Main Area (8 cols) */}
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5">
          {activeSection === 'accounts' && (
            <>
              {/* Accounts Header + Search + PDF/CSV */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Répertoire des Comptes Inscrits
                  </h2>
                  <p className="text-xs text-slate-500">
                    Affinez par rôle ou plage de dates, recherchez un membre et exportez en PDF ou
                    CSV.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px] sm:w-60">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                      placeholder="Nom, email, ville, métier, WhatsApp..."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportStatsCsv}
                    className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                    <span>CSV</span>
                  </button>
                </div>
              </div>

              {/* Filter by Role + Sort Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: `Tous (${memberAccounts.length})` },
                      { id: 'candidat', label: `Candidats (${candidateCount})` },
                      { id: 'entreprise', label: `Entreprises (${enterpriseAccountCount})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAccountRoleFilter(tab.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer tabular-nums ${
                        accountRoleFilter === tab.id
                          ? 'bg-emerald-600 text-white neon-emerald-btn'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <select
                    value={accountSort}
                    onChange={(e) => setAccountSort(e.target.value as any)}
                    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600 cursor-pointer"
                  >
                    <option value="lastLogin">Trier : Dernière connexion</option>
                    <option value="createdAt">Trier : Date d’inscription</option>
                    <option value="name">Trier : Nom (A → Z)</option>
                  </select>
                </div>
              </div>

              {/* Date Range Filter Bar */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Filtre par plage de dates</span>
                    {hasDateFilter && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        {filteredAccounts.length} résultat(s)
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Toutes dates' },
                        { id: 'today', label: "Aujourd'hui" },
                        { id: '7d', label: '7 jours' },
                        { id: '30d', label: '30 jours' },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyDatePreset(preset.id)}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 text-[11px] font-semibold transition cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Filtrer sur
                    </label>
                    <select
                      value={dateFilterField}
                      onChange={(e) => setDateFilterField(e.target.value as any)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      <option value="createdAt">Date d'inscription</option>
                      <option value="lastLoginAt">Dernière connexion</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Du
                    </label>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Au
                    </label>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => applyDatePreset('all')}
                      disabled={!hasDateFilter}
                      className="w-full py-2 px-2.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Effacer</span>
                    </button>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              {loading ? (
                <div className="space-y-3 py-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 bg-slate-100 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : filteredAccounts.length === 0 ? (
                <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl">
                  <Users className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">
                    Aucun compte inscrit trouvé pour ce filtre
                  </p>
                  <p className="text-xs text-slate-500">
                    Modifiez votre recherche ou la plage de dates pour afficher les comptes inscrits
                    sur Supabase.
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Structured Table */}
                  <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          <th className="py-3 px-3.5">
                            {accountRoleFilter === 'entreprise'
                              ? 'Raison Sociale / Entreprise'
                              : accountRoleFilter === 'candidat'
                                ? 'Nom et Prénom'
                                : 'Compte / Nom'}
                          </th>
                          <th className="py-3 px-3.5">Adresse Email</th>
                          <th className="py-3 px-3.5">Téléphone WhatsApp</th>
                          <th className="py-3 px-3.5">Ville</th>
                          <th className="py-3 px-3.5">
                            {accountRoleFilter === 'entreprise'
                              ? "Secteur d'Activité"
                              : accountRoleFilter === 'candidat'
                                ? 'Spécialité / Métier'
                                : 'Spécialité / Secteur'}
                          </th>
                          <th className="py-3 px-3.5">Période de connexion</th>
                          <th className="py-3 px-3 text-right">PDF</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredAccounts.map((acc) => {
                          const waHref = formatWhatsAppHref(acc.phone);
                          const isCompany = acc.role === 'entreprise';
                          const lastActivity = acc.lastLoginAt || acc.createdAt;
                          return (
                            <tr
                              key={acc.id}
                              className="hover:bg-emerald-50/35 transition align-top"
                            >
                              <td className="py-3.5 px-3.5">
                                <div className="font-bold text-slate-900">{acc.name}</div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                      isCompany
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    }`}
                                  >
                                    {isCompany ? 'Entreprise' : 'Candidat'}
                                  </span>
                                  {isCompany && acc.verificationStatus && (
                                    <span
                                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                        acc.verificationStatus === 'approved'
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : acc.verificationStatus === 'rejected'
                                            ? 'bg-red-50 text-red-700 border-red-200'
                                            : 'bg-amber-50 text-amber-800 border-amber-200'
                                      }`}
                                    >
                                      {acc.verificationStatus === 'approved'
                                        ? 'Validée'
                                        : acc.verificationStatus === 'rejected'
                                          ? 'Refusée'
                                          : 'En attente'}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-3.5 text-slate-700 break-all max-w-[180px]">
                                <a
                                  href={`mailto:${acc.email}`}
                                  className="hover:text-emerald-700 hover:underline font-medium"
                                >
                                  {acc.email || '—'}
                                </a>
                              </td>
                              <td className="py-3.5 px-3.5 whitespace-nowrap">
                                {waHref ? (
                                  <a
                                    href={waHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-mono text-emerald-700 hover:underline font-semibold"
                                  >
                                    {acc.phone}
                                  </a>
                                ) : (
                                  <span className="text-slate-500">{acc.phone || '—'}</span>
                                )}
                              </td>
                              <td className="py-3.5 px-3.5 text-slate-700 font-medium whitespace-nowrap">
                                {acc.city || '—'}
                              </td>
                              <td className="py-3.5 px-3.5 text-slate-700 max-w-[160px]">
                                <span className="font-medium">
                                  {acc.specialtyOrSector || 'Non renseigné'}
                                </span>
                                {isCompany && acc.rccmNumber && (
                                  <span className="block text-[10px] font-mono text-slate-500 mt-0.5">
                                    RCCM: {acc.rccmNumber}
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-3.5 whitespace-nowrap">
                                <div className="font-semibold text-emerald-700 text-[11px]">
                                  {getRelativeActivityLabel(lastActivity)}
                                  {acc.loginCount ? ` · ${acc.loginCount}x` : ''}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono tabular-nums mt-0.5">
                                  Dern.: {formatFrenchDateTime(lastActivity)}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                                  Insc.: {formatFrenchDateTime(acc.createdAt)}
                                </div>
                              </td>
                              <td className="py-3.5 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => exportSingleAccountToPdf(acc)}
                                  title="Télécharger la fiche PDF de ce compte"
                                  className="p-2 rounded-xl bg-slate-100 hover:bg-emerald-600 text-slate-600 hover:text-white transition cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card View */}
                  <div className="md:hidden space-y-3">
                    {filteredAccounts.map((acc) => {
                      const waHref = formatWhatsAppHref(acc.phone);
                      const isCompany = acc.role === 'entreprise';
                      const lastActivity = acc.lastLoginAt || acc.createdAt;
                      return (
                        <div
                          key={acc.id}
                          className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {acc.name}
                              </p>
                              <span
                                className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                  isCompany
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`}
                              >
                                {isCompany ? 'Entreprise / PME' : 'Candidat'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => exportSingleAccountToPdf(acc)}
                              className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Download className="w-3.5 h-3.5 text-emerald-600" />
                              <span>PDF</span>
                            </button>
                          </div>

                          <div className="space-y-1.5 text-xs text-slate-700 pt-1">
                            <div className="flex items-center gap-2 break-all">
                              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{acc.email}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              {waHref ? (
                                <a
                                  href={waHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-mono text-emerald-700 font-semibold"
                                >
                                  {acc.phone}
                                </a>
                              ) : (
                                <span>{acc.phone || 'Non renseigné'}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{acc.city || 'Non renseignée'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>
                                <strong>
                                  {isCompany ? "Secteur d'activité : " : 'Spécialité / Métier : '}
                                </strong>
                                {acc.specialtyOrSector || 'Non renseigné'}
                              </span>
                            </div>
                            <div className="flex items-start gap-2 pt-1 border-t border-slate-200/70 text-[11px] text-slate-500">
                              <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold text-emerald-700">
                                  {getRelativeActivityLabel(lastActivity)}
                                </span>
                                <span className="block font-mono">
                                  Dernière connexion : {formatFrenchDateTime(lastActivity)}
                                </span>
                                <span className="block font-mono">
                                  Inscrit le : {formatFrenchDateTime(acc.createdAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}

          {/* NEW TAB: PUBLISH & MANAGE OFFERS, STAGES, CONCOURS & BOURSES */}
          {activeSection === 'opportunities' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <PlusCircle className="w-5 h-5 text-emerald-600" />
                  <span>Publier une Offre d'Emploi, Stage, Concours ou Bourse</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Publiez directement depuis votre administration. L'annonce apparaît instantanément
                  sur la page Annonces & Concours et peut notifier tous les abonnés Push.
                </p>
              </div>

              <form onSubmit={handlePublishOpportunity} className="space-y-4">
                {/* Category selector */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['Emploi', 'Stage', 'Concours', 'Bourse'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setOppForm((prev) => ({
                          ...prev,
                          type: cat,
                          contractType:
                            cat === 'Concours'
                              ? 'Fonction Publique'
                              : cat === 'Stage'
                                ? 'Stage'
                                : cat === 'Bourse'
                                  ? 'Bourse'
                                  : 'CDI',
                        }))
                      }
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        oppForm.type === cat
                          ? 'bg-emerald-600 text-white border-emerald-600 neon-emerald-btn'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>{cat}</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Intitulé du poste / Concours / Bourse *
                    </label>
                    <input
                      type="text"
                      required
                      value={oppForm.title}
                      onChange={(e) => setOppForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder={
                        oppForm.type === 'Concours'
                          ? 'ex: Concours Direct MINFOPRA — 200 Auditeurs'
                          : 'ex: Ingénieur Développement Web & Mobile'
                      }
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Organisme / Ministère / Entreprise *
                    </label>
                    <input
                      type="text"
                      required
                      value={oppForm.organization}
                      onChange={(e) => setOppForm((p) => ({ ...p, organization: e.target.value }))}
                      placeholder="ex: MINFOPRA / ENAM / Entreprise Partenaire"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ville / Localisation *
                    </label>
                    <select
                      value={oppForm.location}
                      onChange={(e) => setOppForm((p) => ({ ...p, location: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      <option value="Tout le Cameroun">Tout le Cameroun</option>
                      {CAMEROON_CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Secteur d'activité
                    </label>
                    <select
                      value={oppForm.sector}
                      onChange={(e) => setOppForm((p) => ({ ...p, sector: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      {CAMEROON_SECTORS.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Type de contrat / Statut
                    </label>
                    <select
                      value={oppForm.contractType}
                      onChange={(e) => setOppForm((p) => ({ ...p, contractType: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      {CAMEROON_CONTRACT_TYPES.map((ct) => (
                        <option key={ct} value={ct}>
                          {ct}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Salaire / Allocation / Prise en charge
                    </label>
                    <input
                      type="text"
                      value={oppForm.salaryOrStipend}
                      onChange={(e) =>
                        setOppForm((p) => ({ ...p, salaryOrStipend: e.target.value }))
                      }
                      placeholder="ex: 350 000 FCFA / mois"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Diplôme / Niveau requis
                    </label>
                    <input
                      type="text"
                      value={oppForm.degreeRequired}
                      onChange={(e) =>
                        setOppForm((p) => ({ ...p, degreeRequired: e.target.value }))
                      }
                      placeholder="ex: Bac+3 / Licence"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Date limite de dépôt
                    </label>
                    <input
                      type="text"
                      value={oppForm.deadline}
                      onChange={(e) => setOppForm((p) => ({ ...p, deadline: e.target.value }))}
                      placeholder="ex: 30 Octobre 2026"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Contact WhatsApp de candidature (sans +)
                  </label>
                  <input
                    type="text"
                    value={oppForm.whatsAppContact}
                    onChange={(e) =>
                      setOppForm((p) => ({ ...p, whatsAppContact: e.target.value }))
                    }
                    placeholder="237699001122"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Description complète de l'offre ou du concours *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={oppForm.description}
                    onChange={(e) => setOppForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Détaillez les missions, conditions d'accès, modalités de dépôt de dossier..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Critères / Pièces à fournir (1 élément par ligne)
                  </label>
                  <textarea
                    rows={3}
                    value={oppForm.requirements}
                    onChange={(e) => setOppForm((p) => ({ ...p, requirements: e.target.value }))}
                    placeholder={
                      'CV actualisé en PDF\nPhotocopie CNI & Diplôme\nLettre de motivation adressée au recruteur'
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={oppForm.sendPush}
                      onChange={(e) => setOppForm((p) => ({ ...p, sendPush: e.target.checked }))}
                      className="w-4 h-4 rounded accent-emerald-600"
                    />
                    <span>Notifier automatiquement les abonnés Push lors de la publication</span>
                  </label>

                  <button
                    type="submit"
                    disabled={isPublishingOpp}
                    className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    {isPublishingOpp ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <PlusCircle className="w-4 h-4" />
                    )}
                    <span>Publier en ligne maintenant</span>
                  </button>
                </div>
              </form>

              {/* Published Opportunities Management List */}
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Annonces & Concours publiés ({opportunities.length})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Mettez en pause, réactivez ou supprimez n'importe quelle publication.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 sm:w-52">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={oppSearch}
                        onChange={(e) => setOppSearch(e.target.value)}
                        placeholder="Filtrer les offres..."
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                    <select
                      value={oppTypeFilter}
                      onChange={(e) => setOppTypeFilter(e.target.value as any)}
                      className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <option value="Tous">Tous</option>
                      <option value="Emploi">Emploi</option>
                      <option value="Stage">Stage</option>
                      <option value="Concours">Concours</option>
                      <option value="Bourse">Bourse</option>
                    </select>
                  </div>
                </div>

                {filteredOpportunities.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-200 rounded-2xl text-xs text-slate-500">
                    Aucune offre publiée dans la base Supabase pour le moment. Utilisez le
                    formulaire ci-dessus pour publier votre première annonce ou concours !
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredOpportunities.map((opp) => {
                      const isPaused = opp.status === 'paused';
                      return (
                        <div
                          key={opp.id}
                          className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                {opp.type}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  isPaused
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-900 text-white'
                                }`}
                              >
                                {isPaused ? 'En pause' : 'En ligne'}
                              </span>
                              <h4 className="text-sm font-bold text-slate-900 truncate">
                                {opp.title}
                              </h4>
                            </div>
                            <p className="text-xs text-slate-600">
                              {opp.organization} · {opp.location} · {opp.contractType} · Limite:{' '}
                              {opp.deadline}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleOpportunityStatus(opp)}
                              disabled={oppActionId === opp.id}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              {isPaused ? (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Activer</span>
                                </>
                              ) : (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Pause</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteOpportunity(opp)}
                              disabled={oppActionId === opp.id}
                              className="p-2 rounded-xl bg-white hover:bg-red-50 border border-red-200 text-red-600 cursor-pointer disabled:opacity-50"
                              title="Supprimer cette annonce"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: COMPANY VERIFICATIONS */}
          {activeSection === 'verifications' && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Validation des Inscriptions Entreprises
                  </h2>
                  <p className="text-xs text-slate-500">
                    Vérifiez les attestations légales (RCCM, NIU, Patente) avant d'activer la
                    publication.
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
                    <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : filteredCompanies.length === 0 ? (
                <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl">
                  <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">
                    Aucun dossier entreprise dans cette catégorie
                  </p>
                  <p className="text-xs text-slate-500">
                    Les nouvelles entreprises qui importent leur justificatif apparaîtront ici en
                    temps réel.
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

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                        <button
                          type="button"
                          onClick={() => handlePreviewDocument(company)}
                          disabled={docLoadingUid === company.uid || !company.docUrl}
                          className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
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
            </>
          )}

          {/* TAB 4: REAL-TIME WEB PUSH DIAGNOSTICS (SUPABASE) */}
          {activeSection === 'push-diagnostics' && (
            <WebPushDiagnosticsPanel
              getIdToken={getIdToken}
              currentUserId={currentUser?.id}
              currentUserEmail={currentUser?.email}
              onSubscriberCountChange={(count) =>
                setMetrics((prev) => ({ ...prev, pushSubscribers: count }))
              }
              onNotifyToast={(toast) => setToastMsg(toast)}
            />
          )}
        </section>

        {/* Right Panel: Push & Notification Broadcaster */}
        <section className="xl:col-span-4 bg-white border border-slate-200 neon-emerald-ring rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Diffusion Alerte Mobile</h2>
              <p className="text-[11px] text-slate-500">
                Envoie une notification système en direct & arrière-plan
              </p>
            </div>
          </div>

          {/* Device Push Status & Quick Activation / Test */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                <span>Cet appareil :</span>
              </span>
              <span
                className={`font-bold ${
                  adminPushStatus === 'subscribed'
                    ? 'text-emerald-700'
                    : adminPushStatus === 'denied'
                      ? 'text-red-600'
                      : 'text-amber-700'
                }`}
              >
                {adminPushStatus === 'subscribed'
                  ? 'Abonné Push'
                  : adminPushStatus === 'denied'
                    ? 'Bloqué navigateur'
                    : adminPushStatus === 'unsupported'
                      ? 'Non supporté'
                      : 'Non activé'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleActivateAdminPush}
                disabled={adminPushBusy || adminPushStatus === 'unsupported'}
                className="py-2 px-2.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
              >
                {adminPushStatus === 'subscribed' ? 'Ré-synchroniser' : 'Activer Push'}
              </button>
              <button
                type="button"
                onClick={handleTestAdminPush}
                disabled={adminPushBusy}
                className="py-2 px-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
              >
                Tester sur cet écran
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('push-diagnostics')}
              className="w-full py-2 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5 text-emerald-700" />
              <span>Ouvrir le diagnostic temps réel ({metrics.pushSubscribers})</span>
            </button>
          </div>

          <form onSubmit={handleBroadcastPush} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Catégorie</label>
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
      <SectorTrendsChart compact onSelectSector={() => setActiveTab('annonces-concours')} />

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
