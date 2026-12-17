import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  BellRing,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Send,
  Smartphone,
  Database,
  KeyRound,
  Trash2,
  Loader2,
  Clock,
  Radio,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  getCurrentBrowserPushSubscription,
  inspectLocalPushEnvironment,
  subscribeToSystemPush,
  showInstantLocalNotification,
  type LocalPushDiagnostics,
} from '../lib/pushNotifications';
import { formatFrenchDateTime } from '../lib/exportAccountsPdf';

export interface SanitizedPushSubscriber {
  id: string;
  provider: string;
  endpointHost: string;
  userUid: string | null;
  userEmail: string | null;
  userRole: string;
  createdAt: string;
  storageSource: 'supabase-sql' | 'supabase-storage' | 'memory';
}

export interface PushDiagnosticsSnapshot {
  checkedAt: string;
  vapidReady: boolean;
  vapidPersistent: boolean;
  vapidSource: 'env' | 'supabase-sql' | 'supabase-storage' | 'tmp-cache' | 'generated';
  vapidPublicKeyPreview: string;
  supabaseAdminConfigured: boolean;
  supabaseTableReady: boolean;
  supabaseTableError: string | null;
  counts: {
    total: number;
    supabaseSql: number;
    supabaseStorage: number;
    memory: number;
    byRole: {
      candidat: number;
      entreprise: number;
      superadmin: number;
    };
  };
  subscribers: SanitizedPushSubscriber[];
}

export interface PushDeliveryResultItem {
  subscriberId: string;
  provider: string;
  endpointHost: string;
  userEmail: string | null;
  userRole: string;
  ok: boolean;
  statusCode: number | null;
  durationMs: number;
  errorMessage?: string;
  pruned?: boolean;
}

interface DeliveryReport {
  checkedAt: string;
  totalTargeted: number;
  sent: number;
  failed: number;
  pruned: number;
  totalDurationMs: number;
  results: PushDeliveryResultItem[];
}

interface WebPushDiagnosticsPanelProps {
  getIdToken: () => Promise<string | null>;
  currentUserId?: string;
  currentUserEmail?: string;
  onSubscriberCountChange?: (count: number) => void;
  onNotifyToast: (toast: { ok: boolean; text: string }) => void;
}

const VAPID_SOURCE_LABELS: Record<PushDiagnosticsSnapshot['vapidSource'], string> = {
  env: 'Variables Env (Permanent)',
  'supabase-sql': 'Supabase SQL (Permanent)',
  'supabase-storage': 'Supabase Storage (Permanent)',
  'tmp-cache': 'Cache temporaire (/tmp)',
  generated: 'Clé éphémère (mémoire)',
};

const STORAGE_SOURCE_BADGE: Record<
  SanitizedPushSubscriber['storageSource'],
  { label: string; cls: string }
> = {
  'supabase-sql': {
    label: 'Supabase SQL',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  'supabase-storage': {
    label: 'Supabase Storage',
    cls: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  memory: {
    label: 'Session serveur',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

export const WebPushDiagnosticsPanel: React.FC<WebPushDiagnosticsPanelProps> = ({
  getIdToken,
  currentUserId,
  currentUserEmail,
  onSubscriberCountChange,
  onNotifyToast,
}) => {
  const [snapshot, setSnapshot] = useState<PushDiagnosticsSnapshot | null>(null);
  const [localDiag, setLocalDiag] = useState<LocalPushDiagnostics | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [resyncBusy, setResyncBusy] = useState(false);

  // Live Test Sender form state
  const [targetMode, setTargetMode] = useState<'all' | 'role' | 'subscriber'>('all');
  const [targetRole, setTargetRole] = useState<'candidat' | 'entreprise' | 'superadmin'>('candidat');
  const [selectedSubscriberId, setSelectedSubscriberId] = useState('');
  const [testTitle, setTestTitle] = useState('Mboko Jobs — Test Push Temps Réel');
  const [testBody, setTestBody] = useState(
    'Notification de diagnostic envoyée depuis le tableau de bord Super Admin Supabase.'
  );
  const [testUrl, setTestUrl] = useState('/#/annonces-concours');
  const [sendingTest, setSendingTest] = useState(false);
  const [quickDirectBusy, setQuickDirectBusy] = useState(false);
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);
  const [lastReport, setLastReport] = useState<DeliveryReport | null>(null);
  const [swLiveReceipt, setSwLiveReceipt] = useState<{
    title: string;
    body: string;
    receivedAt: string;
  } | null>(null);

  const fetchDiagnostics = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const [token, localEnv] = await Promise.all([
          getIdToken(),
          inspectLocalPushEnvironment(),
        ]);
        setLocalDiag(localEnv);

        if (!token) return;
        const res = await fetch('/api/superadmin/push/diagnostics', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.success && data.diagnostics) {
          setSnapshot(data.diagnostics);
          onSubscriberCountChange?.(data.diagnostics.counts?.total ?? 0);
          if (
            data.diagnostics.subscribers?.length > 0 &&
            !selectedSubscriberId
          ) {
            setSelectedSubscriberId(data.diagnostics.subscribers[0].id);
          }
        }
      } catch {
        if (!silent) {
          onNotifyToast({
            ok: false,
            text: 'Impossible de charger les diagnostics Web Push Supabase.',
          });
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [getIdToken, onSubscriberCountChange, onNotifyToast, selectedSubscriberId]
  );

  useEffect(() => {
    fetchDiagnostics(false);
  }, [fetchDiagnostics]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      fetchDiagnostics(true);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, fetchDiagnostics]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'MBOKO_PUSH_RECEIVED' && event.data?.payload) {
        setSwLiveReceipt({
          title: String(event.data.payload.title || 'Mboko Jobs'),
          body: String(event.data.payload.body || ''),
          receivedAt: String(event.data.payload.receivedAt || new Date().toISOString()),
        });
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleSwMessage);
  }, []);

  const handleResyncThisDevice = async () => {
    setResyncBusy(true);
    try {
      const token = await getIdToken();
      const res = await subscribeToSystemPush({
        idToken: token,
        role: 'superadmin',
        userUid: currentUserId || null,
        userEmail: currentUserEmail || null,
      });
      onNotifyToast({ ok: res.ok, text: res.message });
      await fetchDiagnostics(false);
    } finally {
      setResyncBusy(false);
    }
  };

  const handleQuickDirectPushTest = async () => {
    setQuickDirectBusy(true);
    setSwLiveReceipt(null);
    try {
      const token = await getIdToken();
      if (!token) {
        onNotifyToast({ ok: false, text: 'Session expirée. Veuillez vous reconnecter.' });
        return;
      }

      // 1. Ensure this device has an active, VAPID-synced Push subscription
      const syncRes = await subscribeToSystemPush({
        idToken: token,
        role: 'superadmin',
        userUid: currentUserId || null,
        userEmail: currentUserEmail || null,
        silentWelcome: true,
      });

      if (!syncRes.ok) {
        onNotifyToast({ ok: false, text: syncRes.message });
        await fetchDiagnostics(true);
        return;
      }

      const activeSubscription =
        syncRes.subscription || (await getCurrentBrowserPushSubscription());

      // 2. Send a real Web Push notification directly from the backend to this device
      const res = await fetch('/api/superadmin/push/quick-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subscription: activeSubscription,
          title: 'Mboko Jobs — Test Rapide Push Direct',
          body: `Alerte vérifiée en direct à ${new Date().toLocaleTimeString('fr-FR')} depuis votre console Super Admin.`,
          url: '/#/dashboard-superadmin',
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success || !data.report) {
        onNotifyToast({
          ok: false,
          text: data?.message || "Échec du test rapide d'envoi Push direct.",
        });
        return;
      }

      const report = data.report as DeliveryReport;
      setLastReport(report);

      if (report.sent > 0) {
        onNotifyToast({
          ok: true,
          text: `Push direct déclenché et livré en ${report.totalDurationMs} ms (HTTP ${
            report.results[0]?.statusCode ?? 201
          }) !`,
        });
      } else {
        // Fallback: verify local notification permission if external push provider rejected
        const localShown = await showInstantLocalNotification(
          'Mboko Jobs — Alerte Locale de Secours',
          'Le serveur Push a renvoyé une erreur ; consultez le rapport de diagnostic ci-dessous.',
          '/#/dashboard-superadmin'
        );
        onNotifyToast({
          ok: false,
          text: localShown
            ? `Échec serveur Push (${report.results[0]?.errorMessage || 'HTTP ERR'}), mais alerte locale navigateur OK.`
            : `Échec du test Push direct (${report.results[0]?.errorMessage || 'Aucun abonné'}).`,
        });
      }

      await fetchDiagnostics(true);
    } catch {
      onNotifyToast({
        ok: false,
        text: "Erreur réseau lors du test rapide d'envoi Push direct.",
      });
    } finally {
      setQuickDirectBusy(false);
    }
  };

  const runLivePushTest = async (override?: {
    mode: 'all' | 'role' | 'subscriber';
    subscriberId?: string;
    targetRole?: string;
  }) => {
    const mode = override?.mode || targetMode;
    const subscriberId = override?.subscriberId || selectedSubscriberId;
    const role = override?.targetRole || targetRole;

    if (mode === 'subscriber' && !subscriberId) {
      onNotifyToast({
        ok: false,
        text: 'Sélectionnez un appareil abonné dans la liste pour le test ciblé.',
      });
      return;
    }

    if (override?.subscriberId) {
      setRowBusyId(override.subscriberId);
    } else {
      setSendingTest(true);
    }

    try {
      const token = await getIdToken();
      if (!token) {
        onNotifyToast({ ok: false, text: 'Session expirée. Veuillez vous reconnecter.' });
        return;
      }

      const directSub = await getCurrentBrowserPushSubscription();

      const res = await fetch('/api/superadmin/push/test-send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: testTitle.trim() || 'Mboko Jobs — Test Push Temps Réel',
          body:
            testBody.trim() ||
            'Notification de diagnostic envoyée depuis le tableau de bord Super Admin.',
          url: testUrl.trim() || '/#/annonces-concours',
          mode,
          targetRole: mode === 'role' ? role : undefined,
          subscriberId: mode === 'subscriber' ? subscriberId : undefined,
          directSubscription: directSub,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success || !data.report) {
        onNotifyToast({
          ok: false,
          text: data?.message || "Échec lors de l'envoi du test Web Push.",
        });
        return;
      }

      const report = data.report as DeliveryReport;
      setLastReport(report);

      if (report.totalTargeted === 0) {
        onNotifyToast({
          ok: false,
          text: "Aucun appareil abonné trouvé dans Supabase pour cette cible. Cliquez sur « S'abonner / Synchroniser cet appareil » d'abord.",
        });
      } else if (report.sent > 0) {
        onNotifyToast({
          ok: true,
          text: `Test envoyé en ${report.totalDurationMs} ms : ${report.sent} livré(s), ${report.failed} échec(s)${
            report.pruned ? `, ${report.pruned} expiré(s) nettoyé(s)` : ''
          }.`,
        });
      } else {
        onNotifyToast({
          ok: false,
          text: `0 notification livrée (${report.failed} échec(s)). Consultez le rapport détaillé ci-dessous.`,
        });
      }

      // Refresh subscriber list in case expired endpoints were automatically pruned
      await fetchDiagnostics(true);
    } catch {
      onNotifyToast({ ok: false, text: "Erreur réseau lors du test d'envoi Web Push." });
    } finally {
      setSendingTest(false);
      setRowBusyId(null);
    }
  };

  const handleDeleteSubscriber = async (sub: SanitizedPushSubscriber) => {
    setRowBusyId(sub.id);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch(
        `/api/superadmin/push/subscribers/${encodeURIComponent(sub.id)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        onNotifyToast({
          ok: true,
          text: `Abonnement ${sub.userEmail || sub.provider} supprimé de Supabase.`,
        });
        await fetchDiagnostics(false);
      }
    } finally {
      setRowBusyId(null);
    }
  };

  const handleLocalBrowserPing = async () => {
    const shown = await showInstantLocalNotification(
      testTitle.trim() || 'Mboko Jobs — Test Local Navigateur',
      testBody.trim() || 'Votre navigateur affiche correctement les notifications système.',
      testUrl.trim() || '/#/dashboard-superadmin'
    );
    onNotifyToast({
      ok: shown,
      text: shown
        ? 'Notification locale affichée immédiatement sur cet écran.'
        : "Autorisation bloquée ou absente. Cliquez sur « Synchroniser cet appareil » d'abord.",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header + Live Auto-Refresh Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" />
            <span>Diagnostic Web Push Temps Réel (Supabase)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Vérifiez l'état du Service Worker, des clés VAPID et de la table Supabase{' '}
            <span className="font-mono text-slate-700">push_subscriptions</span>, puis testez
            l'envoi en direct aux abonnés.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleQuickDirectPushTest}
            disabled={quickDirectBusy}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold neon-emerald-btn flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
          >
            {quickDirectBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Zap className="w-3.5 h-3.5" />
            )}
            <span>{quickDirectBusy ? 'Envoi direct...' : 'Test rapide Push direct'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`px-3 py-2 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition cursor-pointer ${
              autoRefresh
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${autoRefresh ? 'animate-pulse text-emerald-600' : ''}`} />
            <span>{autoRefresh ? 'Temps réel (15s)' : 'Auto-refresh off'}</span>
          </button>

          <button
            type="button"
            onClick={() => fetchDiagnostics(false)}
            disabled={loading}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200 flex items-center gap-1.5 cursor-pointer transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Scanner</span>
          </button>
        </div>
      </div>

      {/* Live Service Worker Receipt Confirmation Banner */}
      {swLiveReceipt && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold">
                Alerte Push reçue en direct par le Service Worker : {swLiveReceipt.title}
              </p>
              <p className="text-[11px] text-emerald-800 truncate">{swLiveReceipt.body}</p>
            </div>
          </div>
          <span className="text-[10px] font-mono text-emerald-700 shrink-0">
            {formatFrenchDateTime(swLiveReceipt.receivedAt)}
          </span>
        </div>
      )}

      {/* 3-Column Live Health Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Card 1: VAPID & Server */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
              Clés VAPID Serveur
            </span>
            {snapshot?.vapidReady ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> Actives
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                <AlertTriangle className="w-3 h-3" /> Init...
              </span>
            )}
          </div>
          <p className="text-xs font-bold text-slate-900">
            {snapshot ? VAPID_SOURCE_LABELS[snapshot.vapidSource] : 'Vérification...'}
          </p>
          <p className="text-[11px] font-mono text-slate-500 truncate">
            Clé : {snapshot?.vapidPublicKeyPreview || '—'}
          </p>
        </div>

        {/* Card 2: Supabase Push Storage */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              Base Supabase Push
            </span>
            {snapshot?.supabaseTableReady ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> Table SQL OK
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                <AlertTriangle className="w-3 h-3" /> Fallback actif
              </span>
            )}
          </div>
          <p className="text-xs font-bold text-slate-900 tabular-nums">
            {snapshot?.counts.total ?? 0} abonné(s) actif(s)
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {snapshot?.counts.byRole.candidat ?? 0} Candidat ·{' '}
            {snapshot?.counts.byRole.entreprise ?? 0} PME ·{' '}
            {snapshot?.counts.byRole.superadmin ?? 0} Admin
          </p>
        </div>

        {/* Card 3: Current Browser / Service Worker */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
              Votre Navigateur
            </span>
            {localDiag?.hasSubscription && localDiag?.vapidKeyMatchesServer !== false ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> Prêt
              </span>
            ) : localDiag?.permission === 'denied' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 text-red-700 text-[10px] font-bold">
                <XCircle className="w-3 h-3" /> Bloqué
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                <AlertTriangle className="w-3 h-3" /> À activer
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-600 space-y-0.5">
            <p>
              Service Worker :{' '}
              <strong className={localDiag?.serviceWorkerActive ? 'text-emerald-700' : 'text-amber-700'}>
                {localDiag?.serviceWorkerActive ? 'Actif' : 'Inactif'}
              </strong>
            </p>
            <p>
              Clé VAPID locale :{' '}
              <strong
                className={
                  localDiag?.vapidKeyMatchesServer === true
                    ? 'text-emerald-700'
                    : localDiag?.vapidKeyMatchesServer === false
                      ? 'text-red-600'
                      : 'text-slate-600'
                }
              >
                {localDiag?.vapidKeyMatchesServer === true
                  ? 'Synchronisée'
                  : localDiag?.vapidKeyMatchesServer === false
                    ? 'Désynchronisée (cliquez Synchroniser)'
                    : 'Non abonné'}
              </strong>
            </p>
          </div>
          <div className="flex items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={handleResyncThisDevice}
              disabled={resyncBusy}
              className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition cursor-pointer disabled:opacity-50"
            >
              {resyncBusy ? 'Synchro...' : 'Synchroniser cet appareil'}
            </button>
            <button
              type="button"
              onClick={handleLocalBrowserPing}
              className="py-1.5 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold transition cursor-pointer"
            >
              Ping local
            </button>
          </div>
        </div>
      </div>

      {/* Warning banner if SQL table not yet executed */}
      {snapshot && !snapshot.supabaseTableReady && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">
              Table SQL <span className="font-mono">push_subscriptions</span> non détectée (mode
              fallback actif)
            </p>
            <p className="text-[11px] text-amber-800">
              Exécutez <span className="font-mono">supabase-schema.sql</span> dans votre SQL Editor
              Supabase pour stocker les abonnés et les clés VAPID directement en PostgreSQL.
            </p>
          </div>
        </div>
      )}

      {/* Real-Time Push Test Composer */}
      <div className="p-5 rounded-2xl border border-emerald-500/30 bg-emerald-50/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <BellRing className="w-4 h-4 text-emerald-600" />
            <span>Envoyer une Notification Test en Temps Réel</span>
          </h3>
          {snapshot?.checkedAt && (
            <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Dernier scan : {formatFrenchDateTime(snapshot.checkedAt)}
            </span>
          )}
        </div>

        {/* Target Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setTargetMode('all')}
            className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              targetMode === 'all'
                ? 'bg-emerald-600 text-white border-emerald-600 neon-emerald-btn'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Tous les abonnés ({snapshot?.counts.total ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setTargetMode('role')}
            className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              targetMode === 'role'
                ? 'bg-emerald-600 text-white border-emerald-600 neon-emerald-btn'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Cibler un rôle précis
          </button>
          <button
            type="button"
            onClick={() => setTargetMode('subscriber')}
            className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              targetMode === 'subscriber'
                ? 'bg-emerald-600 text-white border-emerald-600 neon-emerald-btn'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Un appareil précis
          </button>
        </div>

        {targetMode === 'role' && (
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Rôle destinataire
            </label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as any)}
              className="w-full sm:w-72 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
            >
              <option value="candidat">
                Candidats ({snapshot?.counts.byRole.candidat ?? 0})
              </option>
              <option value="entreprise">
                Entreprises / PME ({snapshot?.counts.byRole.entreprise ?? 0})
              </option>
              <option value="superadmin">
                Super Admin ({snapshot?.counts.byRole.superadmin ?? 0})
              </option>
            </select>
          </div>
        )}

        {targetMode === 'subscriber' && (
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Appareil abonné Supabase
            </label>
            <select
              value={selectedSubscriberId}
              onChange={(e) => setSelectedSubscriberId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
            >
              {!snapshot?.subscribers?.length ? (
                <option value="">Aucun appareil abonné disponible</option>
              ) : (
                snapshot.subscribers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.userEmail || 'Visiteur anonyme'} ({s.userRole}) — {s.provider} [#{s.id.slice(0, 6)}]
                  </option>
                ))
              )}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Titre de la notification test
            </label>
            <input
              type="text"
              value={testTitle}
              onChange={(e) => setTestTitle(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Lien d'ouverture au clic
            </label>
            <input
              type="text"
              value={testUrl}
              onChange={(e) => setTestUrl(e.target.value)}
              placeholder="/#/annonces-concours"
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Message de la notification test
          </label>
          <textarea
            rows={2}
            value={testBody}
            onChange={(e) => setTestBody(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 resize-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-slate-600 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Les endpoints expirés (HTTP 404 / 410) sont nettoyés automatiquement.</span>
          </span>
          <button
            type="button"
            onClick={() => runLivePushTest()}
            disabled={sendingTest}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn transition flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {sendingTest ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Lancer l'envoi test temps réel</span>
          </button>
        </div>
      </div>

      {/* Live Delivery Report */}
      {lastReport && (
        <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Rapport de Livraison Web Push en Direct</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                Livrés: {lastReport.sent}
              </span>
              <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-bold">
                Échecs: {lastReport.failed}
              </span>
              {lastReport.pruned > 0 && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                  Nettoyés: {lastReport.pruned}
                </span>
              )}
              <span className="text-slate-400">{lastReport.totalDurationMs} ms</span>
            </div>
          </div>

          {lastReport.results.length === 0 ? (
            <p className="text-xs text-slate-400">
              Aucun appareil n'a été ciblé lors de ce test.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {lastReport.results.map((r) => (
                <div
                  key={`${r.subscriberId}-${r.durationMs}`}
                  className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {r.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">
                        {r.userEmail || 'Visiteur anonyme'}{' '}
                        <span className="text-[10px] font-mono text-slate-400">
                          ({r.userRole}) · {r.provider}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {r.ok
                          ? `Accepté par ${r.endpointHost}`
                          : `${r.errorMessage || 'Erreur de livraison'}${
                              r.pruned ? ' — abonnement expiré supprimé' : ''
                            }`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] tabular-nums">
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        r.ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      HTTP {r.statusCode ?? 'ERR'}
                    </span>
                    <span className="text-slate-400">{r.durationMs} ms</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Supabase Subscribers Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Appareils Abonnés dans Supabase ({snapshot?.subscribers.length ?? 0})
          </h3>
          <span className="text-[11px] text-slate-500">
            Testez ou supprimez individuellement chaque appareil
          </span>
        </div>

        {loading && !snapshot ? (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-14 bg-slate-100 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : !snapshot?.subscribers.length ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-2xl space-y-2">
            <BellRing className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">
              Aucun appareil abonné Web Push trouvé dans Supabase
            </p>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto">
              Cliquez sur « Synchroniser cet appareil » ci-dessus pour abonner votre navigateur et
              tester immédiatement l'envoi en temps réel.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Utilisateur / Rôle</th>
                  <th className="py-2.5 px-3">Fournisseur Push</th>
                  <th className="py-2.5 px-3">Stockage</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {snapshot.subscribers.map((sub) => {
                  const badge = STORAGE_SOURCE_BADGE[sub.storageSource];
                  const isBusy = rowBusyId === sub.id;
                  return (
                    <tr key={sub.id} className="hover:bg-emerald-50/30 transition">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {sub.userEmail || 'Visiteur anonyme'}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {sub.userRole} · #{sub.id.slice(0, 8)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{sub.provider}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {sub.endpointHost}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                        {formatFrenchDateTime(sub.createdAt)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              runLivePushTest({
                                mode: 'subscriber',
                                subscriberId: sub.id,
                              })
                            }
                            disabled={isBusy}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Send className="w-3 h-3" />
                            )}
                            <span>Tester</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSubscriber(sub)}
                            disabled={isBusy}
                            title="Supprimer cet abonnement"
                            className="p-1.5 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-red-200 transition cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
