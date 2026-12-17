import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { UserProfile } from '../context/AuthContext';

export function formatFrenchDateTime(iso?: string | null): string {
  if (!iso) return 'Non renseignée';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Non renseignée';
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatConnectionPeriod(user: UserProfile): string {
  const registered = user.createdAt ? formatFrenchDateTime(user.createdAt) : '—';
  const lastSeen = user.lastLoginAt ? formatFrenchDateTime(user.lastLoginAt) : registered;
  const count = typeof user.loginCount === 'number' && user.loginCount > 0 ? user.loginCount : 1;
  return `Inscrit: ${registered}\nDernière: ${lastSeen} (${count}x)`;
}

function getVerificationLabel(status?: string): string {
  if (status === 'approved') return 'Validée';
  if (status === 'rejected') return 'Refusée';
  if (status === 'pending') return 'En attente';
  return 'Non soumis';
}

export function exportAccountsToPdf(options: {
  accounts: UserProfile[];
  filterType: 'all' | 'candidat' | 'entreprise';
  searchQuery?: string;
}): void {
  const { accounts, filterType, searchQuery } = options;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const nowStr = formatFrenchDateTime(new Date().toISOString());
  const titleMap: Record<typeof filterType, string> = {
    all: 'Liste Complète des Comptes Inscrits (Candidats & Entreprises)',
    candidat: 'Liste des Comptes Candidats Inscrits',
    entreprise: 'Liste des Comptes Entreprises / PME Inscrits',
  };

  // Header Banner
  doc.setFillColor(5, 150, 105);
  doc.rect(0, 0, 297, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('MBOKO JOBS CAMEROUN — Administration Centrale', 14, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(titleMap[filterType], 14, 18);

  // Meta bar
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(9);
  const candidatesCount = accounts.filter((a) => a.role === 'candidat').length;
  const companiesCount = accounts.filter((a) => a.role === 'entreprise').length;
  const metaLine = `Exporté le ${nowStr}   |   Total affiché : ${accounts.length}   |   Candidats : ${candidatesCount}   |   Entreprises : ${companiesCount}${
    searchQuery?.trim() ? `   |   Filtre : "${searchQuery.trim()}"` : ''
  }`;
  doc.text(metaLine, 14, 31);

  let head: string[][];
  let body: string[][];

  if (filterType === 'candidat') {
    head = [
      [
        'Nom et Prénom',
        'Adresse Email',
        'Téléphone WhatsApp',
        'Ville',
        'Spécialité / Métier',
        'Période de connexion',
      ],
    ];
    body = accounts.map((u) => [
      u.name || '—',
      u.email || '—',
      u.phone || '—',
      u.city || '—',
      u.specialtyOrSector || 'Non renseignée',
      formatConnectionPeriod(u),
    ]);
  } else if (filterType === 'entreprise') {
    head = [
      [
        'Raison Sociale / Nom Entreprise',
        'Adresse Email',
        'Téléphone WhatsApp',
        'Ville',
        "Secteur d'Activité",
        'Statut & Période de connexion',
      ],
    ];
    body = accounts.map((u) => [
      u.name || '—',
      u.email || '—',
      u.phone || '—',
      u.city || '—',
      u.specialtyOrSector || 'Non renseigné',
      `${getVerificationLabel(u.verificationStatus)}\n${formatConnectionPeriod(u)}`,
    ]);
  } else {
    head = [
      [
        'Type',
        'Nom / Raison Sociale',
        'Adresse Email',
        'Téléphone WhatsApp',
        'Ville',
        "Spécialité / Secteur d'Activité",
        'Période de connexion',
      ],
    ];
    body = accounts.map((u) => [
      u.role === 'entreprise' ? 'Entreprise' : u.role === 'superadmin' ? 'Super Admin' : 'Candidat',
      u.name || '—',
      u.email || '—',
      u.phone || '—',
      u.city || '—',
      u.specialtyOrSector || '—',
      formatConnectionPeriod(u),
    ]);
  }

  autoTable(doc, {
    startY: 36,
    head,
    body,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [15, 23, 42],
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Mboko Jobs Cameroun — Document confidentiel Super Administrateur — Page ${data.pageNumber} / ${pageCount}`,
        14,
        204
      );
    },
  });

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filePrefix =
    filterType === 'candidat'
      ? 'mboko-jobs-candidats'
      : filterType === 'entreprise'
        ? 'mboko-jobs-entreprises'
        : 'mboko-jobs-comptes';
  doc.save(`${filePrefix}-${dateStamp}.pdf`);
}

export function exportSingleAccountToPdf(user: UserProfile): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const isCompany = user.role === 'entreprise';
  const nowStr = formatFrenchDateTime(new Date().toISOString());

  doc.setFillColor(5, 150, 105);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('MBOKO JOBS CAMEROUN', 16, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    isCompany ? 'Fiche Officielle — Compte Entreprise / PME' : 'Fiche Officielle — Compte Candidat',
    16,
    20
  );

  doc.setTextColor(71, 85, 105);
  doc.setFontSize(9);
  doc.text(`Généré le ${nowStr} depuis le Tableau de Bord Super Admin`, 16, 36);

  const rows: string[][] = isCompany
    ? [
        ['Raison Sociale / Nom Entreprise', user.name || '—'],
        ['Adresse Email', user.email || '—'],
        ['Téléphone WhatsApp', user.phone || '—'],
        ['Ville', user.city || '—'],
        ["Secteur d'Activité", user.specialtyOrSector || 'Non renseigné'],
        ['N° RCCM / NIU', user.rccmNumber || 'Non renseigné'],
        ['Statut de Vérification', getVerificationLabel(user.verificationStatus)],
        ['Date d’inscription', formatFrenchDateTime(user.createdAt)],
        ['Dernière connexion', formatFrenchDateTime(user.lastLoginAt || user.createdAt)],
        ['Nombre de connexions', String(user.loginCount || 1)],
      ]
    : [
        ['Nom et Prénom', user.name || '—'],
        ['Adresse Email', user.email || '—'],
        ['Téléphone WhatsApp', user.phone || '—'],
        ['Ville', user.city || '—'],
        ['Spécialité / Métier', user.specialtyOrSector || 'Non renseignée'],
        ['Date d’inscription', formatFrenchDateTime(user.createdAt)],
        ['Dernière connexion', formatFrenchDateTime(user.lastLoginAt || user.createdAt)],
        ['Nombre de connexions', String(user.loginCount || 1)],
      ];

  autoTable(doc, {
    startY: 42,
    head: [['Champ', 'Information enregistrée']],
    body: rows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 10,
      cellPadding: 4.5,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 68, fillColor: [248, 250, 252] },
    },
  });

  const safeSlug = (user.name || user.email || 'compte')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  doc.save(`mboko-fiche-${safeSlug || 'compte'}.pdf`);
}
