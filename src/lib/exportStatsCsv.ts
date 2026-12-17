import type { UserProfile } from '../context/AuthContext';
import type { OpportunityItem } from '../types';
import { formatFrenchDateTime } from './exportAccountsPdf';

export interface DashboardCsvMetrics {
  totalCompanies: number;
  pendingCompanies: number;
  approvedCompanies: number;
  rejectedCompanies: number;
  totalOpportunities: number;
  totalApplications: number;
  pushSubscribers: number;
}

interface ExportDashboardCsvParams {
  allAccounts: UserProfile[];
  filteredAccounts: UserProfile[];
  opportunities: OpportunityItem[];
  metrics: DashboardCsvMetrics;
  roleFilter: 'all' | 'candidat' | 'entreprise';
  dateField: 'createdAt' | 'lastLoginAt';
  dateFrom: string;
  dateTo: string;
  searchQuery?: string;
}

/**
 * Prevents CSV/Excel formula injection (cells starting with =, +, -, @, \t, \r)
 * and properly quotes values for French Excel (semicolon delimiter).
 */
function escapeCsvCell(raw: unknown): string {
  const str = String(raw ?? '').replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

function rowToCsvLine(cells: unknown[]): string {
  return cells.map(escapeCsvCell).join(';');
}

export function exportDashboardStatsToCsv({
  allAccounts,
  filteredAccounts,
  opportunities,
  metrics,
  roleFilter,
  dateField,
  dateFrom,
  dateTo,
  searchQuery,
}: ExportDashboardCsvParams): void {
  const now = new Date();
  const dateStamp = now.toISOString().slice(0, 10);

  const totalCandidates = allAccounts.filter((a) => a.role === 'candidat').length;
  const totalEnterprises = allAccounts.filter((a) => a.role === 'entreprise').length;
  const filteredCandidates = filteredAccounts.filter((a) => a.role === 'candidat').length;
  const filteredEnterprises = filteredAccounts.filter((a) => a.role === 'entreprise').length;

  const lines: string[] = [];

  // Section 1: Report Metadata & Global KPIs
  lines.push(rowToCsvLine(['MBOKO JOBS CAMEROUN — EXPORT STATISTIQUES SUPER ADMIN']));
  lines.push(rowToCsvLine(['Date de génération', formatFrenchDateTime(now.toISOString())]));
  lines.push(
    rowToCsvLine([
      'Filtres actifs',
      `Rôle: ${roleFilter === 'all' ? 'Tous' : roleFilter} | Critère date: ${
        dateField === 'createdAt' ? "Date d'inscription" : 'Dernière connexion'
      } | Du: ${dateFrom || 'Début'} | Au: ${dateTo || "Aujourd'hui"}${
        searchQuery?.trim() ? ` | Recherche: ${searchQuery.trim()}` : ''
      }`,
    ])
  );
  lines.push('');

  lines.push(rowToCsvLine(['=== 1. INDICATEURS GLOBAUX DE LA PLATEFORME ===']));
  lines.push(rowToCsvLine(['Indicateur', 'Valeur']));
  lines.push(rowToCsvLine(['Total Comptes Inscrits (Global)', allAccounts.length]));
  lines.push(rowToCsvLine(['Candidats Inscrits (Global)', totalCandidates]));
  lines.push(rowToCsvLine(['Entreprises Inscrites (Global)', totalEnterprises]));
  lines.push(rowToCsvLine(['Comptes dans le filtre actuel', filteredAccounts.length]));
  lines.push(rowToCsvLine(['Candidats dans le filtre actuel', filteredCandidates]));
  lines.push(rowToCsvLine(['Entreprises dans le filtre actuel', filteredEnterprises]));
  lines.push(rowToCsvLine(['Dossiers Entreprises Validées', metrics.approvedCompanies]));
  lines.push(rowToCsvLine(['Dossiers Entreprises en Attente', metrics.pendingCompanies]));
  lines.push(rowToCsvLine(['Dossiers Entreprises Refusées', metrics.rejectedCompanies]));
  lines.push(
    rowToCsvLine([
      'Offres / Concours / Stages / Bourses publiés',
      Math.max(metrics.totalOpportunities, opportunities.length),
    ])
  );
  lines.push(rowToCsvLine(['Candidatures / CV reçus', metrics.totalApplications]));
  lines.push(rowToCsvLine(['Appareils abonnés Push Mobile', metrics.pushSubscribers]));
  lines.push('');

  // Section 2: City Breakdown
  const cityStats = new Map<string, { total: number; candidats: number; entreprises: number }>();
  for (const acc of filteredAccounts) {
    const city = (acc.city || 'Non renseignée').trim();
    const cur = cityStats.get(city) || { total: 0, candidats: 0, entreprises: 0 };
    cur.total += 1;
    if (acc.role === 'entreprise') cur.entreprises += 1;
    else cur.candidats += 1;
    cityStats.set(city, cur);
  }

  lines.push(rowToCsvLine(['=== 2. RÉPARTITION PAR VILLE (FILTRE ACTUEL) ===']));
  lines.push(rowToCsvLine(['Ville', 'Total Comptes', 'Candidats', 'Entreprises']));
  Array.from(cityStats.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .forEach(([city, counts]) => {
      lines.push(rowToCsvLine([city, counts.total, counts.candidats, counts.entreprises]));
    });
  lines.push('');

  // Section 3: Opportunities Breakdown by Category
  const oppTypes = ['Emploi', 'Stage', 'Concours', 'Bourse'];
  lines.push(rowToCsvLine(['=== 3. RÉPARTITION DES OPPORTUNITÉS PUBLIÉES ===']));
  lines.push(rowToCsvLine(['Catégorie', 'Total', 'Actives', 'En pause']));
  for (const t of oppTypes) {
    const group = opportunities.filter((o) => o.type === t);
    const activeCount = group.filter((o) => o.status !== 'paused').length;
    const pausedCount = group.filter((o) => o.status === 'paused').length;
    lines.push(rowToCsvLine([t, group.length, activeCount, pausedCount]));
  }
  lines.push('');

  // Section 4: Detailed Registered Accounts Table
  lines.push(rowToCsvLine(['=== 4. DÉTAIL DES COMPTES INSCRITS (FILTRE ACTUEL) ===']));
  lines.push(
    rowToCsvLine([
      'Type de Compte',
      'Nom & Prénom / Raison Sociale',
      'Adresse Email',
      'Téléphone WhatsApp',
      'Ville',
      "Spécialité / Métier ou Secteur d'Activité",
      'N° RCCM / NIU',
      'Statut Validation',
      "Date d'inscription",
      'Dernière connexion',
      'Nombre de connexions',
    ])
  );

  for (const acc of filteredAccounts) {
    const isCompany = acc.role === 'entreprise';
    const statusLabel = isCompany
      ? acc.verificationStatus === 'approved'
        ? 'Validée'
        : acc.verificationStatus === 'rejected'
          ? 'Refusée'
          : 'En attente'
      : 'Actif';

    lines.push(
      rowToCsvLine([
        isCompany ? 'Entreprise / PME' : 'Candidat',
        acc.name || '',
        acc.email || '',
        acc.phone || '',
        acc.city || '',
        acc.specialtyOrSector || '',
        acc.rccmNumber || '',
        statusLabel,
        formatFrenchDateTime(acc.createdAt),
        formatFrenchDateTime(acc.lastLoginAt || acc.createdAt),
        acc.loginCount ?? 1,
      ])
    );
  }

  // UTF-8 BOM ensures accented French characters open cleanly in Microsoft Excel
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mboko-jobs-statistiques-${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
