import { Resend } from 'resend';
import nodemailer from 'nodemailer';

function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || 'mbokojobs@gmail.com').trim();
}

function getFromEmail(): string {
  return (process.env.RESEND_FROM_EMAIL || 'Mboko Jobs <onboarding@resend.dev>').trim();
}

const ADMIN_EMAIL = getAdminEmail();

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey.trim());
}

function createSmtpTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) return null;

  if (host.includes('gmail.com') || user.endsWith('@gmail.com')) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user: user.trim(), pass: pass.trim() },
    });
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user: user.trim(), pass: pass.trim() },
  });
}

interface DispatchMailOptions {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  bcc?: string[];
  attachments?: Array<{ filename: string; content: Buffer; contentType?: string }>;
}

async function dispatchEmail(options: DispatchMailOptions): Promise<{
  success: boolean;
  provider?: 'resend' | 'smtp';
  messageId?: string;
  error?: string;
}> {
  const resend = getResendClient();
  if (resend) {
    try {
      const { data, error } = await resend.emails.send({
        from: getFromEmail(),
        to: Array.isArray(options.to) ? options.to : [options.to],
        bcc: options.bcc && options.bcc.length > 0 ? options.bcc : undefined,
        replyTo: options.replyTo,
        subject: options.subject,
        html: options.html,
        attachments: options.attachments?.map((att) => ({
          filename: att.filename,
          content: att.content,
        })),
      });

      if (!error && data?.id) {
        console.log(`[RESEND] Email envoyé (${options.subject}) -> ID: ${data.id}`);
        return { success: true, provider: 'resend', messageId: data.id };
      }

      console.warn('[RESEND] Avertissement API:', error?.message || error);
      // Fall through to SMTP fallback if configured
      if (!process.env.SMTP_PASS) {
        return { success: false, provider: 'resend', error: error?.message || 'Erreur Resend' };
      }
    } catch (err: any) {
      console.warn('[RESEND] Exception:', err?.message || err);
      if (!process.env.SMTP_PASS) {
        return { success: false, provider: 'resend', error: err?.message || 'Erreur Resend' };
      }
    }
  }

  const transporter = createSmtpTransporter();
  if (transporter) {
    try {
      const info = await transporter.sendMail({
        from: `"Mboko Jobs Cameroun" <${process.env.SMTP_USER}>`,
        to: Array.isArray(options.to) ? options.to.join(',') : options.to,
        bcc: options.bcc?.join(','),
        replyTo: options.replyTo,
        subject: options.subject,
        html: options.html,
        attachments: options.attachments,
      });
      console.log(`[SMTP] Email envoyé (${options.subject}) -> ID: ${info.messageId}`);
      return { success: true, provider: 'smtp', messageId: info.messageId };
    } catch (err: any) {
      console.error('[SMTP] Échec envoi:', err?.message || err);
      return { success: false, provider: 'smtp', error: err?.message || 'Erreur SMTP' };
    }
  }

  console.warn('[EMAIL] Aucun fournisseur actif (RESEND_API_KEY ou SMTP_PASS manquant dans les variables environnement).');
  return { success: false, error: 'Service email non configuré (RESEND_API_KEY manquant).' };
}

export interface EmailParams {
  candidateEmail: string;
  candidateName: string;
  domain: string;
  applicationId: string;
}

export async function sendCandidateConfirmationEmail({
  candidateEmail,
  candidateName,
  domain,
  applicationId,
}: EmailParams) {
  return dispatchEmail({
    to: candidateEmail,
    subject: `[Mboko Jobs] Confirmation de votre dépôt de CV - Réf: ${applicationId}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
        <div style="background: linear-gradient(135deg, #059669 0%, #047857 100%); padding: 28px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 0.5px;">MBOKO JOBS</h1>
          <p style="margin: 6px 0 0 0; font-size: 13px; font-weight: 600; opacity: 0.95;">Portail Emploi & Recrutement au Cameroun</p>
        </div>
        <div style="padding: 28px; color: #334155; line-height: 1.6;">
          <h2 style="color: #0f172a; margin-top: 0; font-size: 18px;">Bonjour ${candidateName},</h2>
          <p>Nous vous confirmons la bonne réception de votre CV et de votre dossier dans la CVthèque Mboko Jobs.</p>
          <div style="background-color: #f8fafc; border-left: 4px solid #059669; padding: 18px; margin: 20px 0; border-radius: 8px;">
            <p style="margin: 0; font-size: 13px; color: #1e293b;"><strong>Référence Candidat :</strong> <span style="font-family: monospace; font-weight: bold; color: #059669;">${applicationId}</span></p>
            <p style="margin: 6px 0 0 0; font-size: 13px; color: #1e293b;"><strong>Domaine d'Activité :</strong> ${domain}</p>
            <p style="margin: 6px 0 0 0; font-size: 13px; color: #1e293b;"><strong>Statut du Dossier :</strong> <span style="color: #059669; font-weight: bold;">En cours de qualification RH</span></p>
          </div>
          <p style="font-size: 14px;">Votre profil sera transmis aux entreprises et PME partenaires en recherche de compétences dans votre secteur à Yaoundé, Douala, Garoua, Bafoussam et dans l'ensemble du Cameroun.</p>
          <div style="margin-top: 24px; padding: 16px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; text-align: center;">
            <p style="margin: 0 0 12px 0; font-size: 13px; font-weight: bold; color: #166534;">Besoin d'un suivi prioritaire sur WhatsApp ?</p>
            <a href="https://wa.me/12896301143?text=Bonjour%20Mboko%20Jobs%20!%20Je%20souhaite%20suivre%20mon%20CV%20Ref%20${applicationId}" style="display: inline-block; background-color: #059669; color: white; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; font-size: 13px;">
              Discuter avec le Service RH sur WhatsApp
            </a>
          </div>
        </div>
        <div style="background-color: #f1f5f9; padding: 18px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
          Mboko Jobs Cameroun • Yaoundé & Douala • Support : +1 (289) 630 1143
        </div>
      </div>
    `,
  });
}

export interface AdminNotificationParams {
  applicationId: string;
  fullName: string;
  email: string;
  phone: string;
  cityCountry: string;
  domain: string;
  educationLevel: string;
  experienceLevel: string;
  contractType: string;
  message?: string;
  cvFile?: { originalname: string; buffer: Buffer; mimetype: string };
  coverLetterFile?: { originalname: string; buffer: Buffer; mimetype: string };
}

export async function sendAdminApplicationNotification(params: AdminNotificationParams) {
  const attachments: Array<{ filename: string; content: Buffer; contentType?: string }> = [];
  if (params.cvFile) {
    attachments.push({
      filename: params.cvFile.originalname,
      content: params.cvFile.buffer,
      contentType: params.cvFile.mimetype,
    });
  }
  if (params.coverLetterFile) {
    attachments.push({
      filename: params.coverLetterFile.originalname,
      content: params.coverLetterFile.buffer,
      contentType: params.coverLetterFile.mimetype,
    });
  }

  return dispatchEmail({
    to: ADMIN_EMAIL,
    replyTo: params.email,
    subject: `[NOUVEAU CV] ${params.fullName} - ${params.domain} (${params.cityCountry})`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; border: 1px solid #059669; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #059669; padding: 20px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px;">Nouveau Dépôt de CV Reçu</h2>
          <p style="margin: 4px 0 0 0; font-size: 13px; opacity: 0.9;">Réf: ${params.applicationId}</p>
        </div>
        <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold; width: 150px;">Nom complet :</td><td style="padding: 8px 0;">${params.fullName}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Téléphone :</td><td style="padding: 8px 0;"><a href="tel:${params.phone}">${params.phone}</a> | <a href="https://wa.me/${params.phone.replace(/[^0-9]/g, '')}">WhatsApp Direct</a></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Email :</td><td style="padding: 8px 0;"><a href="mailto:${params.email}">${params.email}</a></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Ville / Pays :</td><td style="padding: 8px 0;">${params.cityCountry}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Domaine :</td><td style="padding: 8px 0; color: #ea580c; font-weight: bold;">${params.domain}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Niveau d'études :</td><td style="padding: 8px 0;">${params.educationLevel}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Expérience :</td><td style="padding: 8px 0;">${params.experienceLevel}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Type de contrat :</td><td style="padding: 8px 0;">${params.contractType}</td></tr>
          </table>
          ${params.message ? `
            <div style="margin-top: 20px; padding: 14px; background-color: #f8fafc; border-left: 3px solid #059669; border-radius: 6px;">
              <strong>Message du candidat :</strong>
              <p style="margin: 6px 0 0 0; font-style: italic; color: #475569;">"${params.message}"</p>
            </div>
          ` : ''}
          <div style="margin-top: 24px; padding: 12px; background-color: #f0fdf4; border: 1px dashed #059669; border-radius: 8px; font-size: 13px;">
            <strong>Fichiers joints (${attachments.length}) :</strong> ${attachments.map((a) => a.filename).join(', ') || 'Aucun fichier'}
          </div>
        </div>
      </div>
    `,
    attachments,
  });
}

export interface AdminContactParams {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

export async function sendAdminContactNotification(params: AdminContactParams) {
  return dispatchEmail({
    to: ADMIN_EMAIL,
    replyTo: params.email,
    subject: `[CONTACT MBOKO JOBS] ${params.subject} - De: ${params.name}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #059669; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #059669; padding: 20px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 18px;">Nouveau Message via le Formulaire de Contact</h2>
          <p style="margin: 4px 0 0 0; font-size: 13px; opacity: 0.9;">${new Date().toLocaleString('fr-FR')}</p>
        </div>
        <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
          <p><strong>De :</strong> ${params.name} (&lt;<a href="mailto:${params.email}">${params.email}</a>&gt;)</p>
          ${params.phone ? `<p><strong>Téléphone / WhatsApp :</strong> <a href="tel:${params.phone}">${params.phone}</a></p>` : ''}
          <p><strong>Sujet :</strong> ${params.subject}</p>
          <div style="margin-top: 16px; padding: 16px; background-color: #f0fdf4; border-left: 4px solid #059669; border-radius: 8px;">
            <strong style="color: #047857;">Message :</strong>
            <p style="margin: 8px 0 0 0; white-space: pre-wrap; color: #334155;">${params.message}</p>
          </div>
        </div>
      </div>
    `,
  });
}

export interface EmployerRequestEmailParams {
  requestId: string;
  companyName: string;
  contactPerson: string;
  phoneWhatsApp: string;
  email?: string;
  location: string;
  needType: string;
  jobTitle: string;
  positionsCount: number;
  startDate: string;
  salaryBudget?: string;
  requiredSkills: string;
  descriptionFile?: { originalname: string; buffer: Buffer; mimetype: string };
}

export async function sendEmployerRequestNotification(params: EmployerRequestEmailParams) {
  const attachments = params.descriptionFile
    ? [{ filename: params.descriptionFile.originalname, content: params.descriptionFile.buffer, contentType: params.descriptionFile.mimetype }]
    : undefined;

  return dispatchEmail({
    to: ADMIN_EMAIL,
    replyTo: params.email || undefined,
    subject: `[DEMANDE ENTREPRISE] ${params.companyName} recherche ${params.jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; border: 1px solid #059669; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #0f172a; padding: 20px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px;">Nouvelle Demande de Recrutement Entreprise</h2>
          <p style="margin: 4px 0 0 0; font-size: 13px; opacity: 0.85;">Réf: ${params.requestId}</p>
        </div>
        <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold; width: 170px;">Entreprise :</td><td style="padding: 8px 0;">${params.companyName}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Contact RH :</td><td style="padding: 8px 0;">${params.contactPerson}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">WhatsApp / Tél :</td><td style="padding: 8px 0;">${params.phoneWhatsApp}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Email :</td><td style="padding: 8px 0;">${params.email || 'Non renseigné'}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Localisation :</td><td style="padding: 8px 0;">${params.location}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Poste recherché :</td><td style="padding: 8px 0; color: #059669; font-weight: bold;">${params.jobTitle} (${params.positionsCount} poste(s))</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Type de besoin :</td><td style="padding: 8px 0;">${params.needType}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Début souhaité :</td><td style="padding: 8px 0;">${params.startDate}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; font-weight: bold;">Budget / Salaire :</td><td style="padding: 8px 0;">${params.salaryBudget || 'Non renseigné'}</td></tr>
          </table>
          <div style="margin-top: 16px; padding: 14px; background-color: #f8fafc; border-left: 3px solid #059669; border-radius: 6px;">
            <strong>Compétences & missions :</strong>
            <p style="margin: 6px 0 0 0; color: #475569;">${params.requiredSkills}</p>
          </div>
        </div>
      </div>
    `,
    attachments,
  });
}

export async function sendServiceOrderNotification(params: {
  serviceTitle: string;
  fullName: string;
  phone: string;
  email?: string;
  details?: string;
}) {
  return dispatchEmail({
    to: ADMIN_EMAIL,
    replyTo: params.email || undefined,
    subject: `[COMMANDE SERVICE] ${params.serviceTitle} - ${params.fullName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #059669; border-radius: 16px; overflow: hidden;">
        <div style="background-color: #059669; padding: 20px; color: #fff;">
          <h2 style="margin: 0;">Nouvelle Commande de Service RH</h2>
        </div>
        <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
          <p><strong>Service :</strong> ${params.serviceTitle}</p>
          <p><strong>Client :</strong> ${params.fullName}</p>
          <p><strong>Téléphone / WhatsApp :</strong> ${params.phone}</p>
          <p><strong>Email :</strong> ${params.email || 'Non fourni'}</p>
          <p><strong>Précisions :</strong> ${params.details || 'Aucune'}</p>
        </div>
      </div>
    `,
  });
}

export async function sendEventRegistrationNotification(params: {
  eventTitle: string;
  fullName: string;
  phone: string;
  email?: string;
  profileType: string;
}) {
  return dispatchEmail({
    to: ADMIN_EMAIL,
    replyTo: params.email || undefined,
    subject: `[INSCRIPTION ÉVÉNEMENT] ${params.eventTitle} - ${params.fullName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #059669; border-radius: 16px; overflow: hidden;">
        <div style="background-color: #059669; padding: 20px; color: #fff;">
          <h2 style="margin: 0;">Nouvelle Inscription Événement</h2>
        </div>
        <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
          <p><strong>Événement :</strong> ${params.eventTitle}</p>
          <p><strong>Participant :</strong> ${params.fullName} (${params.profileType})</p>
          <p><strong>Téléphone :</strong> ${params.phone}</p>
          <p><strong>Email :</strong> ${params.email || 'Non fourni'}</p>
        </div>
      </div>
    `,
  });
}

export interface BroadcastNotificationParams {
  title: string;
  category: 'Annonce Emploi' | 'Concours' | 'Événement RH' | 'Alerte';
  summary: string;
  recipientEmails: string[];
  linkUrl?: string;
}

export async function sendBroadcastNotificationEmail(params: BroadcastNotificationParams) {
  if (!params.recipientEmails || params.recipientEmails.length === 0) return { success: true };

  return dispatchEmail({
    to: ADMIN_EMAIL,
    bcc: params.recipientEmails.filter((e) => e !== ADMIN_EMAIL),
    subject: `[ALERTE MBOKO JOBS] ${params.category} : ${params.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #10b981; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #059669; padding: 20px; color: #ffffff; text-align: center;">
          <h2 style="margin: 0; font-size: 20px;">Nouvelle Opportunité Disponible</h2>
          <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">Notification Officielle Mboko Jobs Cameroun</p>
        </div>
        <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
          <span style="display: inline-block; background-color: #ecfdf5; color: #047857; padding: 4px 12px; border-radius: 20px; font-weight: bold; font-size: 12px; margin-bottom: 12px;">
            ${params.category}
          </span>
          <h3 style="margin: 0 0 12px 0; color: #0f172a; font-size: 18px;">${params.title}</h3>
          <p style="color: #475569; font-size: 14px; margin-bottom: 20px;">${params.summary}</p>
          <div style="text-align: center; margin-top: 24px;">
            <a href="https://wa.me/12896301143?text=${encodeURIComponent(`Bonjour Mboko Jobs ! Je suis intéressé par : ${params.title}`)}" style="display: inline-block; background-color: #059669; color: white; text-decoration: none; padding: 12px 28px; border-radius: 12px; font-weight: bold; font-size: 14px;">
              Consulter cette opportunité
            </a>
          </div>
        </div>
      </div>
    `,
  });
}

export async function sendNewCompanyVerificationEmail(params: {
  companyName: string;
  email: string;
  phone: string;
  city: string;
  sector: string;
  rccmNumber?: string;
  docOriginalName: string;
}) {
  return dispatchEmail({
    to: ADMIN_EMAIL,
    replyTo: params.email,
    subject: `[VALIDATION ENTREPRISE REQUISE] ${params.companyName} (${params.city})`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #059669; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #0f172a; padding: 20px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 18px;">Nouvelle Entreprise en Attente de Validation</h2>
          <p style="margin: 6px 0 0 0; font-size: 12px; color: #34d399;">Tableau de bord Super Administrateur Mboko Jobs</p>
        </div>
        <div style="padding: 24px; color: #1e293b; line-height: 1.6; font-size: 14px;">
          <p><strong>Entreprise :</strong> ${params.companyName}</p>
          <p><strong>Email :</strong> ${params.email}</p>
          <p><strong>Téléphone / WhatsApp :</strong> ${params.phone || 'Non renseigné'}</p>
          <p><strong>Ville :</strong> ${params.city || 'Cameroun'} · <strong>Secteur :</strong> ${params.sector || 'Général'}</p>
          <p><strong>N° RCCM / NIU :</strong> ${params.rccmNumber || 'Non saisi'}</p>
          <p><strong>Justificatif importé :</strong> ${params.docOriginalName}</p>
          <p style="margin-top: 16px; padding: 12px; background-color: #ecfdf5; border-left: 4px solid #059669; border-radius: 6px;">
            Connectez-vous à votre tableau de bord Super Administrateur pour consulter le justificatif et valider ou refuser ce compte.
          </p>
        </div>
      </div>
    `,
  });
}

export async function sendCompanyVerificationDecisionEmail(params: {
  companyEmail: string;
  companyName: string;
  approved: boolean;
  note?: string;
}) {
  const statusLabel = params.approved ? 'Compte Entreprise Validé' : 'Dossier Entreprise Refusé';
  const accentColor = params.approved ? '#059669' : '#dc2626';
  return dispatchEmail({
    to: params.companyEmail,
    subject: `[Mboko Jobs] ${statusLabel} — ${params.companyName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid ${accentColor}; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: ${accentColor}; padding: 22px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px;">${statusLabel}</h2>
          <p style="margin: 4px 0 0 0; font-size: 13px; opacity: 0.9;">Mboko Jobs Cameroun · Vérification des Recruteurs</p>
        </div>
        <div style="padding: 24px; color: #1e293b; line-height: 1.6; font-size: 14px;">
          <p>Bonjour <strong>${params.companyName}</strong>,</p>
          ${
            params.approved
              ? `<p>Votre justificatif officiel d'entreprise a été vérifié et approuvé par notre administration. Vous pouvez désormais publier vos annonces d'emploi et gérer vos recrutements directement depuis votre Tableau de Bord Entreprise.</p>`
              : `<p>Après examen de votre dossier, votre demande de validation entreprise n'a pas pu être approuvée en l'état.</p>`
          }
          ${
            params.note
              ? `<div style="margin: 16px 0; padding: 12px; background-color: #f8fafc; border-left: 4px solid ${accentColor}; border-radius: 6px;"><strong>Note de l'administration :</strong><br/>${params.note}</div>`
              : ''
          }
        </div>
      </div>
    `,
  });
}
