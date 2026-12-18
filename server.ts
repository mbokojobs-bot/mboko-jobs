import express from "express";
import fs from "fs";
import path from "path";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import {
  initialMiniSites,
  initialEvents,
  initialServices,
  initialArticles,
  initialStats,
} from "./src/data/mockData.js";
import type {
  CandidateApplication,
  EmployerRequest,
  CompanyMiniSite,
  RecruitmentEvent,
  EventRegistration,
  EventProposal,
  CompanyVerificationRecord,
  VerificationStatus,
} from "./src/types.js";
import {
  sendCandidateConfirmationEmail,
  sendAdminApplicationNotification,
  sendAdminContactNotification,
  sendEmployerRequestNotification,
  sendServiceOrderNotification,
  sendEventRegistrationNotification,
  sendBroadcastNotificationEmail,
  sendNewCompanyVerificationEmail,
  sendCompanyVerificationDecisionEmail,
} from "./src/server/emailService.js";
import {
  insertIntoSupabase,
  upsertIntoSupabase,
  selectFromSupabase,
  getSupabaseClient,
  getSupabaseAdminClient,
  hasSupabaseAdminKey,
} from "./src/server/supabaseClient.js";
import {
  type AuthenticatedRequest,
  extractAuthUser,
  isSuperAdminUser,
  requireAuth,
  requireSuperAdmin,
  SUPERADMIN_EMAIL,
} from "./src/server/authMiddleware.js";
import {
  ensureVapidReady,
  getPushDiagnosticsSnapshot,
  getSubscriptionCount,
  isValidPushEndpoint,
  removePushSubscription,
  removePushSubscriptionById,
  savePushSubscription,
  sendDiagnosticPush,
  sendDirectPushToSubscription,
  sendPushBroadcast,
} from "./src/server/pushService.js";

dotenv.config();

const COMPANY_DOCS_DIR = process.env.VERCEL
  ? path.join("/tmp", "mboko-company-docs")
  : path.resolve(process.cwd(), "uploads", "company-docs");
try {
  fs.mkdirSync(COMPANY_DOCS_DIR, { recursive: true });
} catch {
  // Handled gracefully in serverless environments
}

const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 },
  storage: multer.memoryStorage(),
});

const ALLOWED_DOC_EXTENSIONS = new Set([".pdf", ".jpg", ".jpeg", ".png", ".webp"]);
const ALLOWED_DOC_MIMES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const companyDocUpload = multer({
  limits: { fileSize: 5 * 1024 * 1024 },
  storage: multer.memoryStorage(),
});

// In-memory runtime cache (automatically synchronized with Supabase when tables exist)
const applicationsStore: CandidateApplication[] = [];
const employerRequestsStore: EmployerRequest[] = [];
const miniSitesStore: CompanyMiniSite[] = [...initialMiniSites];
const eventsStore: RecruitmentEvent[] = [...initialEvents];
const eventRegistrationsStore: EventRegistration[] = [];
const eventProposalsStore: EventProposal[] = [];
const opportunitiesStore: any[] = [];
const companyVerificationsStore = new Map<string, CompanyVerificationRecord>();
const registeredAccountsStore = new Map<string, any>();
const statsStore = { ...initialStats };

export interface PlatformNotification {
  id: string;
  title: string;
  category: "Annonce Emploi" | "Concours" | "Événement RH" | "Alerte";
  summary: string;
  date: string;
  read?: boolean;
  linkUrl?: string;
}

const notificationsStore: PlatformNotification[] = [];
const alertSubscribersStore: Set<string> = new Set(["mbokojobs@gmail.com"]);

const MBOKO_WHATSAPP_NUMBER = "12896301143";
const MBOKO_ADMIN_EMAIL = process.env.ADMIN_EMAIL || "mbokojobs@gmail.com";

function mapSupabaseVerification(row: any): CompanyVerificationRecord {
  return {
    id: row.uid || row.id,
    uid: row.uid,
    companyName: row.company_name,
    email: row.email,
    phone: row.phone || "",
    city: row.city || "Cameroun",
    sector: row.sector || "Services & Commerce",
    rccmNumber: row.rccm_number || "",
    docFilename: row.doc_filename,
    docOriginalName: row.doc_original_name,
    docMimeType: row.doc_mime_type,
    docUrl: row.doc_url,
    status: (row.status as VerificationStatus) || "pending",
    reviewNote: row.review_note || "",
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at || null,
    reviewedBy: row.reviewed_by || null,
  };
}

async function findCompanyVerificationByUid(
  uid: string
): Promise<CompanyVerificationRecord | null> {
  const cached = companyVerificationsStore.get(uid);
  if (cached) return cached;

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("company_verifications")
        .select("*")
        .eq("uid", uid)
        .single();
      if (data) {
        const mapped = mapSupabaseVerification(data);
        companyVerificationsStore.set(uid, mapped);
        return mapped;
      }
    } catch {
      // Ignore missing table/row
    }
  }
  return null;
}

async function listAllCompanyVerifications(): Promise<CompanyVerificationRecord[]> {
  const merged = new Map<string, CompanyVerificationRecord>(companyVerificationsStore);
  const dbRes = await selectFromSupabase<any>("company_verifications", "submitted_at", 300);
  if (dbRes.ok && Array.isArray(dbRes.data)) {
    for (const row of dbRes.data) {
      if (row.uid && !merged.has(row.uid)) {
        merged.set(row.uid, mapSupabaseVerification(row));
      }
    }
  }
  return Array.from(merged.values()).sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
}

export function createApiApp(): express.Express {
  const app = express();
  app.set("trust proxy", 1);

  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Health & Integration Diagnostics (no secrets exposed)
  app.get("/api/health", (_req, res) => {
    res.json({
      success: true,
      status: "ok",
      runtime: process.env.VERCEL ? "vercel-serverless" : "node-server",
      integrations: {
        resendConfigured: Boolean(process.env.RESEND_API_KEY),
        supabaseConfigured: Boolean(getSupabaseClient()),
        supabaseAdminConfigured: hasSupabaseAdminKey(),
      },
    });
  });

  // 1. Stats Endpoint
  app.get("/api/stats", async (_req, res) => {
    const [appsDb, sitesDb] = await Promise.all([
      selectFromSupabase("applications", "created_at", 500),
      selectFromSupabase("mini_sites", "created_at", 200),
    ]);

    const extraApps = appsDb.ok && appsDb.data ? appsDb.data.length : applicationsStore.length;
    const extraSites = sitesDb.ok && sitesDb.data ? sitesDb.data.length : 0;

    res.json({
      success: true,
      stats: {
        ...statsStore,
        cvsProcessed: statsStore.cvsProcessed + extraApps,
        partnerCompanies: statsStore.partnerCompanies + miniSitesStore.length + extraSites,
      },
    });
  });

  // 2. Admission Endpoint (CV Submission)
  app.get("/api/admission", async (_req, res) => {
    const dbRes = await selectFromSupabase("applications", "created_at", 100);
    if (dbRes.ok && dbRes.data && dbRes.data.length > 0) {
      return res.json({ success: true, source: "supabase", applications: dbRes.data });
    }
    res.json({ success: true, source: "memory", applications: applicationsStore });
  });

  app.post(
    "/api/admission",
    upload.fields([
      { name: "cvFile", maxCount: 1 },
      { name: "coverLetterFile", maxCount: 1 },
    ]),
    async (req, res) => {
      try {
        const {
          fullName,
          phone,
          email,
          cityCountry,
          domain,
          educationLevel,
          experienceLevel,
          contractType,
          message,
        } = req.body;

        if (!fullName || !phone || !email || !domain) {
          return res.status(400).json({
            success: false,
            message:
              "Veuillez remplir tous les champs obligatoires (Nom, Téléphone, Email, Domaine).",
          });
        }

        const files = req.files as { [fieldname: string]: Express.Multer.File[] };
        const cvFile = files?.["cvFile"]?.[0];
        const coverLetterFile = files?.["coverLetterFile"]?.[0];

        const newApplication: CandidateApplication = {
          id: `app-${Date.now()}`,
          fullName: String(fullName).trim(),
          phone: String(phone).trim(),
          email: String(email).trim(),
          cityCountry: String(cityCountry || "Cameroun").trim(),
          domain: String(domain).trim(),
          educationLevel: String(educationLevel || "Non spécifié").trim(),
          experienceLevel: String(experienceLevel || "Débutant").trim(),
          contractType: (contractType || "CDI") as CandidateApplication["contractType"],
          cvFileName: cvFile ? cvFile.originalname : "CV_Depose.pdf",
          coverLetterFileName: coverLetterFile ? coverLetterFile.originalname : undefined,
          message: message ? String(message).trim() : undefined,
          createdAt: new Date().toISOString(),
          status: "Reçu",
        };

        applicationsStore.unshift(newApplication);
        statsStore.cvsProcessed += 1;

        // Persist to Supabase
        const sbInsert = await insertIntoSupabase("applications", {
          external_id: newApplication.id,
          full_name: newApplication.fullName,
          phone: newApplication.phone,
          email: newApplication.email,
          city_country: newApplication.cityCountry,
          domain: newApplication.domain,
          education_level: newApplication.educationLevel,
          experience_level: newApplication.experienceLevel,
          contract_type: newApplication.contractType,
          cv_file_path: newApplication.cvFileName,
          cover_letter_path: newApplication.coverLetterFileName || null,
          message: newApplication.message || null,
          status: newApplication.status,
          created_at: newApplication.createdAt,
        });

        const waMessage = `Bonjour Mboko Jobs !\nJe viens de déposer mon CV sur le site.\n\nNom : ${newApplication.fullName}\nTél : ${newApplication.phone}\nEmail : ${newApplication.email}\nVille : ${newApplication.cityCountry}\nDomaine : ${newApplication.domain}\nContrat : ${newApplication.contractType}\n\nMerci de valider ma candidature.`;
        const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;

        // Send admin email via Resend / SMTP
        let adminMailSuccess = false;
        try {
          const adminRes = await sendAdminApplicationNotification({
            applicationId: newApplication.id,
            fullName: newApplication.fullName,
            email: newApplication.email,
            phone: newApplication.phone,
            cityCountry: newApplication.cityCountry,
            domain: newApplication.domain,
            educationLevel: newApplication.educationLevel,
            experienceLevel: newApplication.experienceLevel,
            contractType: newApplication.contractType,
            message: newApplication.message,
            cvFile,
            coverLetterFile,
          });
          adminMailSuccess = adminRes.success;
        } catch (err) {
          console.error("[ADMISSION] Admin notification email error:", err);
        }

        // Send candidate confirmation email
        let candidateMailSuccess = false;
        try {
          const candRes = await sendCandidateConfirmationEmail({
            candidateEmail: newApplication.email,
            candidateName: newApplication.fullName,
            domain: newApplication.domain,
            applicationId: newApplication.id,
          });
          candidateMailSuccess = candRes.success;
        } catch (err) {
          console.error("[ADMISSION] Candidate confirmation email error:", err);
        }

        res.status(201).json({
          success: true,
          message:
            "Votre CV a été enregistré et transmis avec succès à l'équipe Mboko Jobs.",
          application: newApplication,
          persistedInSupabase: sbInsert.ok,
          whatsAppUrl,
          adminEmail: MBOKO_ADMIN_EMAIL,
          adminMailDelivered: adminMailSuccess,
          candidateMailDelivered: candidateMailSuccess,
        });
      } catch (error) {
        console.error("Error in POST /api/admission:", error);
        res.status(500).json({
          success: false,
          message: "Erreur lors de l'enregistrement de la candidature.",
        });
      }
    }
  );

  // Generic Email sending API endpoint
  app.post("/api/send-email", async (req, res) => {
    try {
      const { to, recipientName, domain } = req.body;
      if (!to) {
        return res.status(400).json({
          success: false,
          message: "L'adresse destinataire (to) est obligatoire.",
        });
      }

      const result = await sendCandidateConfirmationEmail({
        candidateEmail: String(to).trim(),
        candidateName: String(recipientName || "Candidat").trim(),
        domain: String(domain || "Général").trim(),
        applicationId: `ref-${Math.floor(100000 + Math.random() * 900000)}`,
      });

      if (result.success) {
        res.json({
          success: true,
          message: "Email envoyé avec succès.",
          provider: result.provider,
          messageId: result.messageId,
        });
      } else {
        res.status(500).json({
          success: false,
          message: "Échec de l'envoi de l'email.",
          error: result.error,
        });
      }
    } catch (err) {
      console.error("Error in /api/send-email route:", err);
      res.status(500).json({
        success: false,
        message: "Erreur serveur lors de l'envoi de l'email.",
      });
    }
  });

  // Contact Form Endpoint -> Supabase + Resend email to mbokojobs@gmail.com
  app.post("/api/contact", async (req, res) => {
    try {
      const { name, email, phone, subject, message } = req.body;

      if (!name || !email || !message) {
        return res.status(400).json({
          success: false,
          message: "Nom, email et message sont obligatoires.",
        });
      }

      const cleanEmail = String(email).toLowerCase().trim();
      alertSubscribersStore.add(cleanEmail);

      // Persist contact message & subscriber in Supabase
      const [contactDb] = await Promise.all([
        insertIntoSupabase("contact_messages", {
          name: String(name).trim(),
          email: cleanEmail,
          phone: phone ? String(phone).trim() : null,
          subject: String(subject || "Message de Contact Général").trim(),
          message: String(message).trim(),
          status: "Nouveau",
          created_at: new Date().toISOString(),
        }),
        insertIntoSupabase("alert_subscribers", {
          email: cleanEmail,
          created_at: new Date().toISOString(),
        }),
      ]);

      const emailResult = await sendAdminContactNotification({
        name: String(name).trim(),
        email: cleanEmail,
        phone: phone ? String(phone).trim() : undefined,
        subject: String(subject || "Message de Contact Général").trim(),
        message: String(message).trim(),
      });

      res.json({
        success: true,
        message: "Votre message a été transmis avec succès à l'équipe Mboko Jobs.",
        persistedInSupabase: contactDb.ok,
        emailStatus: emailResult,
      });
    } catch (err) {
      console.error("Error in /api/contact:", err);
      res.status(500).json({
        success: false,
        message: "Erreur lors de l'envoi du message de contact.",
      });
    }
  });

  // Notifications API Endpoints
  app.get("/api/notifications", async (_req, res) => {
    const dbRes = await selectFromSupabase("notifications", "created_at", 30);
    const dbNotifs: PlatformNotification[] =
      dbRes.ok && dbRes.data
        ? dbRes.data.map((n: any) => ({
            id: n.id,
            title: n.title,
            category: n.category,
            summary: n.summary,
            date: n.created_at,
            read: n.is_read,
            linkUrl: n.link_url,
          }))
        : [];

    const combined = [...notificationsStore];
    dbNotifs.forEach((n) => {
      if (!combined.some((c) => c.title === n.title && c.summary === n.summary)) {
        combined.push(n);
      }
    });

    res.json({
      success: true,
      notifications: combined,
      unreadCount: combined.filter((n) => !n.read).length,
    });
  });

  app.post("/api/notifications/subscribe", async (req, res) => {
    const { email } = req.body;
    if (!email || !String(email).includes("@")) {
      return res.status(400).json({
        success: false,
        message: "Adresse email valide requise.",
      });
    }
    const cleanEmail = String(email).toLowerCase().trim();
    alertSubscribersStore.add(cleanEmail);

    const dbRes = await insertIntoSupabase("alert_subscribers", {
      email: cleanEmail,
      created_at: new Date().toISOString(),
    });

    res.json({
      success: true,
      persistedInSupabase: dbRes.ok,
      message: `Vous êtes maintenant abonné(e) aux alertes emploi de Mboko Jobs (${cleanEmail}).`,
    });
  });

  app.post("/api/notifications/publish", requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { title, category, summary, linkUrl, extraSubscriptions } = req.body;
      if (!title || !summary) {
        return res.status(400).json({
          success: false,
          message: "Titre et résumé requis.",
        });
      }

      const newNotif: PlatformNotification = {
        id: `notif-${Date.now()}`,
        title: String(title).trim(),
        category: category || "Annonce Emploi",
        summary: String(summary).trim(),
        date: new Date().toISOString(),
        read: false,
        linkUrl,
      };

      notificationsStore.unshift(newNotif);

      await insertIntoSupabase("notifications", {
        title: newNotif.title,
        category: newNotif.category,
        summary: newNotif.summary,
        link_url: linkUrl || null,
        is_read: false,
        created_at: newNotif.date,
      });

      const subscribersList = Array.from(alertSubscribersStore);
      sendBroadcastNotificationEmail({
        title: newNotif.title,
        category: newNotif.category,
        summary: newNotif.summary,
        recipientEmails: subscribersList,
        linkUrl,
      }).catch((err) => console.error("Broadcast email error:", err));

      const sanitizedExtraSubs = Array.isArray(extraSubscriptions)
        ? extraSubscriptions
            .slice(0, 500)
            .filter(
              (s: any) =>
                s &&
                typeof s.endpoint === "string" &&
                s.endpoint.startsWith("https://") &&
                typeof s.p256dh === "string" &&
                typeof s.auth === "string"
            )
            .map((s: any) => ({
              endpoint: s.endpoint,
              keys: { p256dh: s.p256dh, auth: s.auth },
              userUid: typeof s.userUid === "string" ? s.userUid : null,
              userEmail: typeof s.userEmail === "string" ? s.userEmail : null,
              userRole: typeof s.userRole === "string" ? s.userRole : "candidat",
              createdAt: typeof s.createdAt === "string" ? s.createdAt : new Date().toISOString(),
            }))
        : [];

      const pushResult = await sendPushBroadcast({
        title: `${newNotif.category} — ${newNotif.title}`,
        body: newNotif.summary,
        url: linkUrl || "/#/annonces-concours",
        extraSubscriptions: sanitizedExtraSubs,
      });

      res.status(201).json({
        success: true,
        message: "Notification publiée et diffusée aux abonnés.",
        notification: newNotif,
        recipientsCount: subscribersList.length,
        pushSentCount: pushResult.sent,
        pushFailedCount: pushResult.failed,
      });
    } catch (err) {
      console.error("Error in /api/notifications/publish:", err);
      res.status(500).json({
        success: false,
        message: "Erreur lors de la publication de la notification.",
      });
    }
  });

  // ==========================================
  // SUPABASE AUTH REGISTRATION & ACCOUNT DIRECTORY
  // ==========================================
  app.post("/api/auth/register", async (req, res) => {
    try {
      const {
        email,
        password,
        name,
        phone,
        city,
        specialtyOrSector,
        role,
        rccmNumber,
      } = req.body || {};

      const cleanEmail = String(email || "").trim().toLowerCase();
      const cleanPassword = String(password || "");
      const cleanName = String(name || "").trim();
      const cleanPhone = String(phone || "").trim();
      const cleanCity = String(city || "Douala").trim();
      const cleanSector = String(specialtyOrSector || "").trim();

      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          code: "validation_error",
          message: "Adresse email invalide.",
        });
      }
      if (cleanPassword.length < 6) {
        return res.status(400).json({
          success: false,
          code: "validation_error",
          message: "Le mot de passe doit contenir au moins 6 caractères.",
        });
      }
      if (cleanName.length < 2) {
        return res.status(400).json({
          success: false,
          code: "validation_error",
          message: "Veuillez saisir votre nom complet ou raison sociale.",
        });
      }
      if (cleanPhone.replace(/\D/g, "").length < 8) {
        return res.status(400).json({
          success: false,
          code: "validation_error",
          message: "Veuillez saisir un numéro de téléphone WhatsApp valide.",
        });
      }
      if (cleanSector.length < 2) {
        return res.status(400).json({
          success: false,
          code: "validation_error",
          message: "Veuillez préciser votre spécialité ou secteur d'activité.",
        });
      }

      const resolvedRole =
        cleanEmail === SUPERADMIN_EMAIL
          ? "superadmin"
          : role === "entreprise"
            ? "entreprise"
            : "candidat";

      const adminClient = getSupabaseAdminClient();
      if (!adminClient) {
        return res.json({
          success: false,
          fallbackClientSignUp: true,
        });
      }

      const nowIso = new Date().toISOString();
      const verificationStatus = resolvedRole === "entreprise" ? "unsubmitted" : null;

      const userMeta = {
        name: cleanName,
        role: resolvedRole,
        phone: cleanPhone,
        city: cleanCity,
        specialtyOrSector: cleanSector,
        rccmNumber: rccmNumber ? String(rccmNumber).trim() : "",
        verificationStatus: verificationStatus || undefined,
        createdAt: nowIso,
        lastLoginAt: nowIso,
        loginCount: 1,
      };

      const { data: created, error: createError } = await adminClient.auth.admin.createUser({
        email: cleanEmail,
        password: cleanPassword,
        email_confirm: true,
        user_metadata: userMeta,
      });

      if (createError || !created?.user) {
        const msg = createError?.message || "";
        if (/already been registered|already exists|duplicate/i.test(msg)) {
          return res.status(409).json({
            success: false,
            code: "email_exists",
            message: "Cet email est déjà inscrit. Veuillez vous connecter.",
          });
        }
        if (/password.*(weak|short|character)/i.test(msg)) {
          return res.status(400).json({
            success: false,
            code: "validation_error",
            message: "Le mot de passe doit contenir au moins 6 caractères.",
          });
        }
        console.warn("[AUTH] Admin createUser fallback triggered:", msg);
        return res.json({
          success: false,
          fallbackClientSignUp: true,
        });
      }

      const uid = created.user.id;
      const profileRecord = {
        id: uid,
        name: cleanName,
        email: cleanEmail,
        role: resolvedRole,
        phone: cleanPhone,
        city: cleanCity,
        specialtyOrSector: cleanSector,
        rccmNumber: rccmNumber ? String(rccmNumber).trim() : "",
        verificationStatus: verificationStatus || undefined,
        createdAt: nowIso,
        lastLoginAt: nowIso,
        loginCount: 1,
      };

      registeredAccountsStore.set(uid, profileRecord);

      await upsertIntoSupabase(
        "profiles",
        {
          id: uid,
          name: cleanName,
          email: cleanEmail,
          role: resolvedRole,
          phone: cleanPhone,
          city: cleanCity,
          specialty_or_sector: cleanSector,
          rccm_number: profileRecord.rccmNumber || null,
          verification_status: verificationStatus,
          created_at: nowIso,
          last_login_at: nowIso,
          login_count: 1,
        },
        "id"
      ).catch(() => {});

      res.status(201).json({
        success: true,
        autoConfirmed: true,
        user: profileRecord,
      });
    } catch (err) {
      console.error("Error in POST /api/auth/register:", err);
      res.status(500).json({
        success: false,
        message: "Erreur serveur lors de la création du compte.",
      });
    }
  });

  app.post("/api/auth/track-login", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const authUser = req.authUser!;
      const nowIso = new Date().toISOString();
      const body = req.body || {};

      const isAdmin = isSuperAdminUser(authUser);
      const cached = registeredAccountsStore.get(authUser.uid);

      let existingMeta: Record<string, any> = {};
      const adminClient = getSupabaseAdminClient();
      if (adminClient) {
        const { data: userRes } = await adminClient.auth.admin
          .getUserById(authUser.uid)
          .catch(() => ({ data: null }));
        if (userRes?.user?.user_metadata) {
          existingMeta = userRes.user.user_metadata as Record<string, any>;
        }
      }

      const prevCount =
        typeof existingMeta.loginCount === "number"
          ? existingMeta.loginCount
          : typeof cached?.loginCount === "number"
            ? cached.loginCount
            : 0;
      const nextCount = prevCount + 1;

      const resolvedRole = isAdmin
        ? "superadmin"
        : existingMeta.role || cached?.role || (body.role === "entreprise" ? "entreprise" : "candidat");

      const profileRecord = {
        id: authUser.uid,
        name:
          existingMeta.name ||
          cached?.name ||
          String(body.name || "").trim() ||
          authUser.name ||
          (isAdmin ? "Super Admin Mboko" : "Utilisateur Mboko"),
        email: authUser.email || existingMeta.email || "",
        role: resolvedRole,
        phone: existingMeta.phone || cached?.phone || String(body.phone || "").trim() || "",
        city: existingMeta.city || cached?.city || String(body.city || "").trim() || "Douala",
        specialtyOrSector:
          existingMeta.specialtyOrSector ||
          cached?.specialtyOrSector ||
          String(body.specialtyOrSector || "").trim() ||
          "",
        rccmNumber: existingMeta.rccmNumber || cached?.rccmNumber || "",
        verificationStatus: existingMeta.verificationStatus || cached?.verificationStatus,
        verificationNote: existingMeta.verificationNote || cached?.verificationNote || "",
        createdAt: existingMeta.createdAt || cached?.createdAt || nowIso,
        lastLoginAt: nowIso,
        loginCount: nextCount,
      };

      registeredAccountsStore.set(authUser.uid, profileRecord);

      if (adminClient) {
        await adminClient.auth.admin
          .updateUserById(authUser.uid, {
            user_metadata: {
              ...existingMeta,
              ...profileRecord,
            },
          })
          .catch(() => {});
      }

      await upsertIntoSupabase(
        "profiles",
        {
          id: profileRecord.id,
          name: profileRecord.name,
          email: profileRecord.email,
          role: profileRecord.role,
          phone: profileRecord.phone,
          city: profileRecord.city,
          specialty_or_sector: profileRecord.specialtyOrSector,
          rccm_number: profileRecord.rccmNumber || null,
          verification_status: profileRecord.verificationStatus || null,
          verification_note: profileRecord.verificationNote || null,
          created_at: profileRecord.createdAt,
          last_login_at: profileRecord.lastLoginAt,
          login_count: profileRecord.loginCount,
        },
        "id"
      ).catch(() => {});

      res.json({ success: true, profile: profileRecord });
    } catch (err) {
      console.error("Error in POST /api/auth/track-login:", err);
      res.status(500).json({ success: false });
    }
  });

  app.get(
    "/api/superadmin/accounts",
    requireSuperAdmin,
    async (_req: AuthenticatedRequest, res) => {
      try {
        const merged = new Map<string, any>();

        // 1. In-memory recent cache
        for (const [uid, acc] of registeredAccountsStore.entries()) {
          merged.set(uid, acc);
        }

        // 2. Supabase SQL `profiles` table (if created)
        const profilesDb = await selectFromSupabase<any>("profiles", "created_at", 1000);
        if (profilesDb.ok && Array.isArray(profilesDb.data)) {
          for (const row of profilesDb.data) {
            if (!row?.id) continue;
            merged.set(row.id, {
              id: row.id,
              name: row.name || "Utilisateur Mboko",
              email: row.email || "",
              role: row.role || "candidat",
              phone: row.phone || "",
              city: row.city || "Douala",
              specialtyOrSector: row.specialty_or_sector || "",
              rccmNumber: row.rccm_number || "",
              verificationStatus: row.verification_status || undefined,
              verificationNote: row.verification_note || "",
              createdAt: row.created_at || undefined,
              lastLoginAt: row.last_login_at || row.created_at || undefined,
              loginCount: typeof row.login_count === "number" ? row.login_count : 1,
            });
          }
        }

        // 3. Supabase Auth Admin listUsers (always works even before SQL schema is executed!)
        const adminClient = getSupabaseAdminClient();
        if (adminClient) {
          const { data: usersList } = await adminClient.auth.admin
            .listUsers({ page: 1, perPage: 1000 })
            .catch(() => ({ data: null }));
          if (usersList?.users && Array.isArray(usersList.users)) {
            for (const u of usersList.users) {
              const meta = (u.user_metadata || {}) as Record<string, any>;
              const existing = merged.get(u.id) || {};
              const email = (u.email || existing.email || "").toLowerCase();
              const resolvedRole =
                email === SUPERADMIN_EMAIL
                  ? "superadmin"
                  : existing.role || meta.role || "candidat";

              merged.set(u.id, {
                id: u.id,
                name: existing.name || meta.name || email.split("@")[0] || "Utilisateur Mboko",
                email: u.email || existing.email || "",
                role: resolvedRole,
                phone: existing.phone || meta.phone || "",
                city: existing.city || meta.city || "Douala",
                specialtyOrSector: existing.specialtyOrSector || meta.specialtyOrSector || "",
                rccmNumber: existing.rccmNumber || meta.rccmNumber || "",
                verificationStatus: existing.verificationStatus || meta.verificationStatus,
                verificationNote: existing.verificationNote || meta.verificationNote || "",
                createdAt: existing.createdAt || meta.createdAt || u.created_at,
                lastLoginAt:
                  existing.lastLoginAt || meta.lastLoginAt || u.last_sign_in_at || u.created_at,
                loginCount:
                  typeof existing.loginCount === "number"
                    ? existing.loginCount
                    : typeof meta.loginCount === "number"
                      ? meta.loginCount
                      : 1,
              });
            }
          }
        }

        // 4. Merge latest company verification statuses into enterprise accounts
        const verifications = await listAllCompanyVerifications();
        for (const v of verifications) {
          const acc = merged.get(v.uid);
          if (acc) {
            merged.set(v.uid, {
              ...acc,
              verificationStatus: v.status,
              verificationDocUrl: v.docUrl,
              verificationDocName: v.docOriginalName,
              verificationNote: v.reviewNote || acc.verificationNote || "",
              rccmNumber: v.rccmNumber || acc.rccmNumber || "",
            });
          } else {
            merged.set(v.uid, {
              id: v.uid,
              name: v.companyName,
              email: v.email,
              role: "entreprise",
              phone: v.phone,
              city: v.city,
              specialtyOrSector: v.sector,
              rccmNumber: v.rccmNumber || "",
              verificationStatus: v.status,
              verificationDocUrl: v.docUrl,
              verificationDocName: v.docOriginalName,
              verificationNote: v.reviewNote || "",
              createdAt: v.submittedAt,
              lastLoginAt: v.submittedAt,
              loginCount: 1,
            });
          }
        }

        const accounts = Array.from(merged.values()).sort(
          (a, b) =>
            new Date(b.lastLoginAt || b.createdAt || 0).getTime() -
            new Date(a.lastLoginAt || a.createdAt || 0).getTime()
        );

        res.json({ success: true, accounts });
      } catch (err) {
        console.error("Error in GET /api/superadmin/accounts:", err);
        res.status(500).json({
          success: false,
          message: "Impossible de charger la liste des comptes inscrits.",
        });
      }
    }
  );

  // ==========================================
  // WEB PUSH NOTIFICATIONS (VAPID / SERVICE WORKER)
  // ==========================================
  app.get("/api/push/vapid-public-key", async (_req, res) => {
    try {
      const publicKey = await ensureVapidReady();
      res.json({
        success: true,
        publicKey,
      });
    } catch (err) {
      console.error("Error in /api/push/vapid-public-key:", err);
      res.status(500).json({
        success: false,
        message: "Impossible d'initialiser les clés Web Push.",
      });
    }
  });

  app.post("/api/push/subscribe", async (req, res) => {
    try {
      const authUser = await extractAuthUser(req);
      const { subscription, role } = req.body;

      if (
        !subscription?.endpoint ||
        !subscription?.keys?.p256dh ||
        !subscription?.keys?.auth ||
        !isValidPushEndpoint(String(subscription.endpoint))
      ) {
        return res.status(400).json({
          success: false,
          message: "Souscription Push invalide.",
        });
      }

      const resolvedRole = isSuperAdminUser(authUser)
        ? "superadmin"
        : role === "entreprise"
          ? "entreprise"
          : "candidat";

      await savePushSubscription({
        endpoint: String(subscription.endpoint),
        keys: {
          p256dh: String(subscription.keys.p256dh),
          auth: String(subscription.keys.auth),
        },
        userUid: authUser?.uid || null,
        userEmail: authUser?.email || null,
        userRole: resolvedRole,
        createdAt: new Date().toISOString(),
      });

      res.status(201).json({
        success: true,
        message: "Notifications système activées sur cet appareil.",
      });
    } catch (err) {
      console.error("Error in /api/push/subscribe:", err);
      res.status(500).json({
        success: false,
        message: "Erreur lors de l'activation des notifications.",
      });
    }
  });

  app.post("/api/push/unsubscribe", async (req, res) => {
    const { endpoint } = req.body;
    if (endpoint && isValidPushEndpoint(String(endpoint))) {
      await removePushSubscription(String(endpoint));
    }
    res.json({ success: true });
  });

  app.post("/api/push/test", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const authUser = req.authUser!;
      const sub = req.body?.subscription;
      if (
        sub?.endpoint &&
        sub?.keys?.p256dh &&
        sub?.keys?.auth &&
        isValidPushEndpoint(String(sub.endpoint))
      ) {
        const directSub = {
          endpoint: String(sub.endpoint),
          keys: {
            p256dh: String(sub.keys.p256dh),
            auth: String(sub.keys.auth),
          },
          userUid: authUser.uid,
          userEmail: authUser.email,
          userRole: isSuperAdminUser(authUser) ? "superadmin" : authUser.role || "candidat",
          createdAt: new Date().toISOString(),
        };
        const report = await sendDirectPushToSubscription(directSub, {
          title: "Mboko Jobs — Alertes Activées",
          body: "Vous recevrez désormais les nouvelles offres d'emploi et validations en temps réel.",
          url: "/#/annonces-concours",
        });
        return res.json({
          success: true,
          sent: report.sent,
          failed: report.failed,
          report,
        });
      }

      const result = await sendPushBroadcast({
        title: "Mboko Jobs — Alertes Activées",
        body: "Vous recevrez désormais les nouvelles offres d'emploi et validations en temps réel.",
        url: "/#/annonces-concours",
        targetUid: authUser.uid,
      });
      res.json({
        success: true,
        sent: result.sent,
        failed: result.failed,
      });
    } catch (err) {
      console.error("Error in POST /api/push/test:", err);
      res.status(500).json({
        success: false,
        message: "Impossible d'envoyer la notification test.",
      });
    }
  });

  app.get(
    "/api/superadmin/push/diagnostics",
    requireSuperAdmin,
    async (_req: AuthenticatedRequest, res) => {
      try {
        const snapshot = await getPushDiagnosticsSnapshot();
        res.json({
          success: true,
          diagnostics: snapshot,
        });
      } catch (err) {
        console.error("Error in GET /api/superadmin/push/diagnostics:", err);
        res.status(500).json({
          success: false,
          message: "Impossible de charger le diagnostic Web Push.",
        });
      }
    }
  );

  app.post(
    "/api/superadmin/push/quick-test",
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const authUser = req.authUser!;
        const { subscription, title, body, url } = req.body || {};
        const cleanTitle = String(title || "Mboko Jobs — Test Rapide Push Direct")
          .trim()
          .slice(0, 140);
        const cleanBody = String(
          body ||
            "Alerte directe réussie ! Votre Service Worker et le serveur Push Supabase fonctionnent parfaitement."
        )
          .trim()
          .slice(0, 320);
        const safeUrl =
          typeof url === "string" && (url.startsWith("/") || url.startsWith("#"))
            ? url
            : "/#/dashboard-superadmin";

        if (
          subscription?.endpoint &&
          subscription?.keys?.p256dh &&
          subscription?.keys?.auth &&
          isValidPushEndpoint(String(subscription.endpoint))
        ) {
          const report = await sendDirectPushToSubscription(
            {
              endpoint: String(subscription.endpoint),
              keys: {
                p256dh: String(subscription.keys.p256dh),
                auth: String(subscription.keys.auth),
              },
              userUid: authUser.uid,
              userEmail: authUser.email,
              userRole: "superadmin",
              createdAt: new Date().toISOString(),
            },
            {
              title: cleanTitle,
              body: cleanBody,
              url: safeUrl,
            }
          );

          return res.json({
            success: true,
            mode: "direct-device",
            report,
          });
        }

        // Fallback: send to all registered Super Admin devices (or all subscribers if none)
        let report = await sendDiagnosticPush({
          title: cleanTitle,
          body: cleanBody,
          url: safeUrl,
          mode: "role",
          targetRole: "superadmin",
        });

        if (report.totalTargeted === 0) {
          report = await sendDiagnosticPush({
            title: cleanTitle,
            body: cleanBody,
            url: safeUrl,
            mode: "all",
          });
        }

        res.json({
          success: true,
          mode: "saved-subscribers",
          report,
        });
      } catch (err) {
        console.error("Error in POST /api/superadmin/push/quick-test:", err);
        res.status(500).json({
          success: false,
          message: "Erreur lors du test rapide d'envoi Push direct.",
        });
      }
    }
  );

  app.post(
    "/api/superadmin/push/test-send",
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const authUser = req.authUser!;
        const { title, body, url, mode, targetRole, subscriberId, directSubscription } = req.body || {};
        const cleanTitle = String(title || "Mboko Jobs — Test Diagnostic Push").trim().slice(0, 140);
        const cleanBody = String(
          body || "Test en temps réel envoyé depuis le panneau de diagnostic Super Admin."
        )
          .trim()
          .slice(0, 320);

        const resolvedMode =
          mode === "subscriber" ? "subscriber" : mode === "role" ? "role" : "all";

        if (resolvedMode === "subscriber" && !subscriberId) {
          return res.status(400).json({
            success: false,
            message: "Veuillez sélectionner un appareil abonné cible.",
          });
        }

        const safeUrl =
          typeof url === "string" && (url.startsWith("/") || url.startsWith("#"))
            ? url
            : "/#/annonces-concours";

        const parsedDirectSub =
          directSubscription?.endpoint &&
          directSubscription?.keys?.p256dh &&
          directSubscription?.keys?.auth &&
          isValidPushEndpoint(String(directSubscription.endpoint))
            ? {
                endpoint: String(directSubscription.endpoint),
                keys: {
                  p256dh: String(directSubscription.keys.p256dh),
                  auth: String(directSubscription.keys.auth),
                },
                userUid: authUser.uid,
                userEmail: authUser.email,
                userRole: "superadmin",
                createdAt: new Date().toISOString(),
              }
            : null;

        const report = await sendDiagnosticPush({
          title: cleanTitle,
          body: cleanBody,
          url: safeUrl,
          mode: resolvedMode,
          targetRole: targetRole ? String(targetRole) : undefined,
          subscriberId: subscriberId ? String(subscriberId) : undefined,
          directSubscription: parsedDirectSub,
        });

        res.json({
          success: true,
          report,
        });
      } catch (err) {
        console.error("Error in POST /api/superadmin/push/test-send:", err);
        res.status(500).json({
          success: false,
          message: "Erreur lors de l'envoi du test Push temps réel.",
        });
      }
    }
  );

  app.delete(
    "/api/superadmin/push/subscribers/:id",
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const subscriberId = String(req.params.id || "").trim();
        if (!/^[a-f0-9]{16}$/i.test(subscriberId)) {
          return res.status(400).json({
            success: false,
            message: "Identifiant d'abonné invalide.",
          });
        }
        const removed = await removePushSubscriptionById(subscriberId);
        res.json({
          success: true,
          removed,
        });
      } catch (err) {
        console.error("Error in DELETE /api/superadmin/push/subscribers/:id:", err);
        res.status(500).json({
          success: false,
          message: "Impossible de supprimer cet abonnement Push.",
        });
      }
    }
  );

  // ==========================================
  // COMPANY VERIFICATION & SUPERADMIN RBAC ROUTES
  // ==========================================
  app.post(
    "/api/company-verification/upload",
    requireAuth,
    companyDocUpload.single("verificationDoc"),
    async (req: AuthenticatedRequest, res) => {
      try {
        const authUser = req.authUser!;
        const file = req.file;
        const { companyName, phone, city, sector, rccmNumber } = req.body;

        if (!file) {
          return res.status(400).json({
            success: false,
            message:
              "Veuillez joindre un justificatif officiel d'entreprise (RCCM, Patente, NIU ou Attestation).",
          });
        }

        const ext = path.extname(file.originalname || "").toLowerCase();
        if (!ALLOWED_DOC_EXTENSIONS.has(ext) || !ALLOWED_DOC_MIMES.has(file.mimetype)) {
          return res.status(400).json({
            success: false,
            message: "Format non autorisé. Formats acceptés : PDF, JPG, PNG, WEBP (max 5 Mo).",
          });
        }

        const safeUid = authUser.uid.replace(/[^a-zA-Z0-9_-]/g, "");
        const baseName = path
          .basename(file.originalname, ext)
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 48);
        const storedFilename = `${safeUid}_${Date.now()}_${baseName || "justificatif"}${ext}`;
        const destPath = path.resolve(COMPANY_DOCS_DIR, storedFilename);

        if (!destPath.startsWith(COMPANY_DOCS_DIR + path.sep)) {
          return res.status(400).json({
            success: false,
            message: "Nom de fichier invalide.",
          });
        }

        fs.mkdirSync(COMPANY_DOCS_DIR, { recursive: true });
        fs.writeFileSync(destPath, file.buffer);

        const sbStorageClient = getSupabaseClient();
        if (sbStorageClient) {
          sbStorageClient.storage
            .from("company-docs")
            .upload(storedFilename, file.buffer, {
              contentType: file.mimetype,
              upsert: true,
            })
            .catch(() => {});
        }

        const cleanCompanyName = String(companyName || authUser.name || "Entreprise Partenaire").trim();
        const record: CompanyVerificationRecord = {
          id: authUser.uid,
          uid: authUser.uid,
          companyName: cleanCompanyName,
          email: authUser.email || String(req.body.email || "").trim(),
          phone: String(phone || "").trim(),
          city: String(city || "Douala").trim(),
          sector: String(sector || "Services & Commerce").trim(),
          rccmNumber: rccmNumber ? String(rccmNumber).trim() : "",
          docFilename: storedFilename,
          docOriginalName: file.originalname,
          docMimeType: file.mimetype,
          docUrl: `/api/company-verification/doc/${encodeURIComponent(storedFilename)}`,
          status: "pending",
          reviewNote: "",
          submittedAt: new Date().toISOString(),
          reviewedAt: null,
          reviewedBy: null,
        };

        companyVerificationsStore.set(authUser.uid, record);

        const supabase = getSupabaseClient();
        if (supabase) {
          await supabase
            .from("company_verifications")
            .upsert(
              {
                uid: record.uid,
                company_name: record.companyName,
                email: record.email,
                phone: record.phone,
                city: record.city,
                sector: record.sector,
                rccm_number: record.rccmNumber || null,
                doc_filename: record.docFilename,
                doc_original_name: record.docOriginalName,
                doc_mime_type: record.docMimeType,
                doc_url: record.docUrl,
                status: "pending",
                review_note: null,
                submitted_at: record.submittedAt,
                reviewed_at: null,
                reviewed_by: null,
              },
              { onConflict: "uid" }
            )
            .then(({ error }) => {
              if (error && !/permission denied/i.test(error.message)) {
                console.warn("[Supabase] company_verifications upsert:", error.message);
              }
            });
        }

        sendNewCompanyVerificationEmail({
          companyName: record.companyName,
          email: record.email,
          phone: record.phone,
          city: record.city,
          sector: record.sector,
          rccmNumber: record.rccmNumber,
          docOriginalName: record.docOriginalName,
        }).catch((err) => console.warn("[Mail] Admin company alert error:", err));

        sendPushBroadcast({
          title: "Nouvelle entreprise à valider",
          body: `${record.companyName} (${record.city}) a importé son justificatif officiel.`,
          url: "/#/dashboard-superadmin",
          targetRole: "superadmin",
        }).catch(() => {});

        res.status(201).json({
          success: true,
          message:
            "Justificatif enregistré. Votre dossier entreprise est en attente de validation par l'administrateur.",
          verification: record,
        });
      } catch (err) {
        console.error("Error in POST /api/company-verification/upload:", err);
        res.status(500).json({
          success: false,
          message: "Erreur lors de l'envoi du document justificatif.",
        });
      }
    }
  );

  app.get("/api/company-verification/me", requireAuth, async (req: AuthenticatedRequest, res) => {
    const authUser = req.authUser!;
    const verification = await findCompanyVerificationByUid(authUser.uid);
    res.json({
      success: true,
      verification,
      isSuperAdmin: isSuperAdminUser(authUser),
    });
  });

  app.get(
    "/api/company-verification/doc/:filename",
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const authUser = req.authUser!;
      const rawFilename = String(req.params.filename || "");
      const safeName = path.basename(rawFilename);
      const safeUid = authUser.uid.replace(/[^a-zA-Z0-9_-]/g, "");

      const isOwner = safeName.startsWith(`${safeUid}_`);
      if (!isSuperAdminUser(authUser) && !isOwner) {
        return res.status(403).json({
          success: false,
          message: "Accès interdit à ce justificatif.",
        });
      }

      const resolved = path.resolve(COMPANY_DOCS_DIR, safeName);
      if (!resolved.startsWith(COMPANY_DOCS_DIR + path.sep)) {
        return res.status(400).json({
          success: false,
          message: "Nom de fichier invalide.",
        });
      }

      const ext = path.extname(safeName).toLowerCase();
      const mimeMap: Record<string, string> = {
        ".pdf": "application/pdf",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
      };
      const contentType = mimeMap[ext] || "application/octet-stream";

      if (fs.existsSync(resolved)) {
        res.setHeader("Content-Type", contentType);
        res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
        return res.sendFile(resolved);
      }

      const sbStorageClient = getSupabaseClient();
      if (sbStorageClient) {
        try {
          const { data: blob, error } = await sbStorageClient.storage
            .from("company-docs")
            .download(safeName);
          if (!error && blob) {
            const arrayBuffer = await blob.arrayBuffer();
            res.setHeader("Content-Type", contentType);
            res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
            return res.send(Buffer.from(arrayBuffer));
          }
        } catch {
          // Fall through to 404
        }
      }

      return res.status(404).json({
        success: false,
        message: "Document justificatif introuvable.",
      });
    }
  );

  app.get(
    "/api/superadmin/companies",
    requireSuperAdmin,
    async (_req: AuthenticatedRequest, res) => {
      const companies = await listAllCompanyVerifications();
      const [pushCount, appsDb, oppsDb] = await Promise.all([
        getSubscriptionCount(),
        selectFromSupabase("applications", "created_at", 500),
        selectFromSupabase("opportunities", "created_at", 500),
      ]);

      const pendingCount = companies.filter((c) => c.status === "pending").length;
      const approvedCount = companies.filter((c) => c.status === "approved").length;
      const rejectedCount = companies.filter((c) => c.status === "rejected").length;

      res.json({
        success: true,
        companies,
        metrics: {
          totalCompanies: companies.length,
          pendingCompanies: pendingCount,
          approvedCompanies: approvedCount,
          rejectedCompanies: rejectedCount,
          totalOpportunities:
            opportunitiesStore.length + (oppsDb.ok && oppsDb.data ? oppsDb.data.length : 0),
          totalApplications:
            applicationsStore.length + (appsDb.ok && appsDb.data ? appsDb.data.length : 0),
          pushSubscribers: pushCount,
        },
      });
    }
  );

  app.post(
    "/api/superadmin/companies/:uid/validate",
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const targetUid = String(req.params.uid || "").trim();
        const { action, note } = req.body;

        if (action !== "approve" && action !== "reject") {
          return res.status(400).json({
            success: false,
            message: "Action invalide. Utilisez 'approve' ou 'reject'.",
          });
        }

        const record = await findCompanyVerificationByUid(targetUid);
        if (!record) {
          return res.status(404).json({
            success: false,
            message: "Dossier entreprise introuvable.",
          });
        }

        const nextStatus: VerificationStatus = action === "approve" ? "approved" : "rejected";
        const updatedRecord: CompanyVerificationRecord = {
          ...record,
          status: nextStatus,
          reviewNote: note ? String(note).trim() : "",
          reviewedAt: new Date().toISOString(),
          reviewedBy: req.authUser?.email || SUPERADMIN_EMAIL,
        };

        companyVerificationsStore.set(targetUid, updatedRecord);

        const supabase = getSupabaseClient();
        if (supabase) {
          await supabase
            .from("company_verifications")
            .update({
              status: nextStatus,
              review_note: updatedRecord.reviewNote || null,
              reviewed_at: updatedRecord.reviewedAt,
              reviewed_by: updatedRecord.reviewedBy,
            })
            .eq("uid", targetUid);

          await supabase
            .from("profiles")
            .update({
              verification_status: nextStatus,
              verification_note: updatedRecord.reviewNote || null,
            })
            .eq("id", targetUid);
        }

        const adminClient = getSupabaseAdminClient();
        if (adminClient) {
          const { data: uRes } = await adminClient.auth.admin
            .getUserById(targetUid)
            .catch(() => ({ data: null }));
          if (uRes?.user) {
            await adminClient.auth.admin
              .updateUserById(targetUid, {
                user_metadata: {
                  ...(uRes.user.user_metadata || {}),
                  verificationStatus: nextStatus,
                  verificationNote: updatedRecord.reviewNote || "",
                },
              })
              .catch(() => {});
          }
        }

        const cachedAcc = registeredAccountsStore.get(targetUid);
        if (cachedAcc) {
          registeredAccountsStore.set(targetUid, {
            ...cachedAcc,
            verificationStatus: nextStatus,
            verificationNote: updatedRecord.reviewNote || "",
          });
        }

        const approved = nextStatus === "approved";

        if (approved) {
          notificationsStore.unshift({
            id: `notif-comp-${Date.now()}`,
            title: `Nouveau recruteur vérifié : ${updatedRecord.companyName}`,
            category: "Alerte",
            summary: `${updatedRecord.companyName} (${updatedRecord.sector}, ${updatedRecord.city}) est désormais validée sur Mboko Jobs.`,
            date: new Date().toISOString(),
            read: false,
          });
        }

        if (updatedRecord.email) {
          sendCompanyVerificationDecisionEmail({
            companyEmail: updatedRecord.email,
            companyName: updatedRecord.companyName,
            approved,
            note: updatedRecord.reviewNote,
          }).catch((err) => console.warn("[Mail] Company decision email warning:", err));
        }

        sendPushBroadcast({
          title: approved
            ? "Compte Entreprise Validé"
            : "Mise à jour dossier entreprise",
          body: approved
            ? `Félicitations ${updatedRecord.companyName} ! Vous pouvez maintenant publier vos annonces d'emploi.`
            : updatedRecord.reviewNote ||
              "Votre justificatif doit être corrigé depuis votre tableau de bord.",
          url: "/#/dashboard-entreprise",
          targetUid,
        }).catch(() => {});

        res.json({
          success: true,
          message: approved
            ? `${updatedRecord.companyName} a été validée avec succès.`
            : `${updatedRecord.companyName} a été refusée.`,
          verification: updatedRecord,
        });
      } catch (err) {
        console.error("Error in POST /api/superadmin/companies/:uid/validate:", err);
        res.status(500).json({
          success: false,
          message: "Erreur lors de la validation du dossier entreprise.",
        });
      }
    }
  );

  // Opportunities API (Jobs, Internships, Concours, Scholarships)
  app.get("/api/opportunities", async (_req, res) => {
    const dbRes = await selectFromSupabase("opportunities", "created_at", 100);
    const dbOpps =
      dbRes.ok && dbRes.data
        ? dbRes.data
            .filter((o: any) => o.status !== "paused")
            .map((o: any) => ({
              id: o.id,
              title: o.title,
              organization: o.organization,
              type: o.type,
              sector: o.sector || undefined,
              location: o.location,
              deadline: o.deadline || "Non précisée",
              publishedAt: "Récemment",
              contractType: o.contract_type,
              salaryOrStipend: o.salary_or_stipend,
              degreeRequired: o.degree_required,
              description: o.description,
              requirements: Array.isArray(o.requirements) ? o.requirements : [],
              whatsAppContact: o.whatsapp_contact || "237699001122",
              isHot: Boolean(o.is_hot),
              ownerUid: o.owner_uid || undefined,
              authorEmail: o.author_email || undefined,
              status: o.status || "active",
            }))
        : [];

    const activeMemoryOpps = opportunitiesStore.filter((o) => o.status !== "paused");
    const seen = new Set<string>();
    const combined = [...activeMemoryOpps, ...dbOpps].filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });

    res.json({
      success: true,
      opportunities: combined,
    });
  });

  app.get(
    "/api/superadmin/opportunities",
    requireSuperAdmin,
    async (_req: AuthenticatedRequest, res) => {
      const dbRes = await selectFromSupabase("opportunities", "created_at", 300);
      const dbOpps =
        dbRes.ok && dbRes.data
          ? dbRes.data.map((o: any) => ({
              id: o.id,
              title: o.title,
              organization: o.organization,
              type: o.type,
              sector: o.sector || undefined,
              location: o.location,
              deadline: o.deadline || "Non précisée",
              publishedAt: "Récemment",
              contractType: o.contract_type,
              salaryOrStipend: o.salary_or_stipend,
              degreeRequired: o.degree_required,
              description: o.description,
              requirements: Array.isArray(o.requirements) ? o.requirements : [],
              whatsAppContact: o.whatsapp_contact || "237699001122",
              isHot: Boolean(o.is_hot),
              ownerUid: o.owner_uid || undefined,
              authorEmail: o.author_email || undefined,
              status: o.status || "active",
              createdAt: o.created_at,
            }))
          : [];

      const seen = new Set<string>();
      const combined = [...opportunitiesStore, ...dbOpps].filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });

      res.json({
        success: true,
        opportunities: combined,
      });
    }
  );

  app.get("/api/company/opportunities", requireAuth, async (req: AuthenticatedRequest, res) => {
    const authUser = req.authUser!;
    const verification = await findCompanyVerificationByUid(authUser.uid);

    const dbRes = await selectFromSupabase("opportunities", "created_at", 200);
    const dbOpps =
      dbRes.ok && dbRes.data
        ? dbRes.data
            .filter(
              (o: any) =>
                o.owner_uid === authUser.uid ||
                (authUser.email &&
                  o.author_email &&
                  String(o.author_email).toLowerCase() === authUser.email.toLowerCase())
            )
            .map((o: any) => ({
              id: o.id,
              title: o.title,
              organization: o.organization,
              type: o.type,
              sector: o.sector || undefined,
              location: o.location,
              deadline: o.deadline || "Non précisée",
              publishedAt: "Récemment",
              contractType: o.contract_type,
              salaryOrStipend: o.salary_or_stipend,
              degreeRequired: o.degree_required,
              description: o.description,
              requirements: Array.isArray(o.requirements) ? o.requirements : [],
              whatsAppContact: o.whatsapp_contact || "237699001122",
              isHot: Boolean(o.is_hot),
              ownerUid: o.owner_uid || undefined,
              authorEmail: o.author_email || undefined,
              status: o.status || "active",
              createdAt: o.created_at,
            }))
        : [];

    const memoryOpps = opportunitiesStore.filter(
      (o) =>
        o.ownerUid === authUser.uid ||
        (authUser.email &&
          o.authorEmail &&
          String(o.authorEmail).toLowerCase() === authUser.email.toLowerCase())
    );

    const seen = new Set<string>();
    const combined = [...memoryOpps, ...dbOpps].filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });

    res.json({
      success: true,
      verification,
      opportunities: combined,
    });
  });

  app.post("/api/opportunities", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const authUser = req.authUser!;
      const isAdmin = isSuperAdminUser(authUser);

      if (!isAdmin) {
        const verification = await findCompanyVerificationByUid(authUser.uid);
        if (!verification || verification.status !== "approved") {
          return res.status(403).json({
            success: false,
            message:
              verification?.status === "rejected"
                ? "Votre dossier entreprise a été refusé. Veuillez soumettre un justificatif conforme."
                : "Votre entreprise doit d'abord être validée par le Super Administrateur avant de publier une annonce.",
          });
        }
      }

      const {
        title,
        organization,
        type,
        sector,
        location,
        deadline,
        contractType,
        salaryOrStipend,
        degreeRequired,
        description,
        requirements,
        whatsAppContact,
      } = req.body;

      if (!title || !organization || !description) {
        return res.status(400).json({
          success: false,
          message: "Titre, organisation et description sont obligatoires.",
        });
      }

      const reqArray = Array.isArray(requirements)
        ? requirements
        : String(requirements || "")
            .split("\n")
            .map((r) => r.trim())
            .filter(Boolean);

      const newOpp = {
        id: `opp-${Date.now()}`,
        title: String(title).trim(),
        organization: String(organization).trim(),
        type: type || "Emploi",
        sector: sector ? String(sector).trim() : "Commerce, Vente & Marketing",
        location: String(location || "Cameroun").trim(),
        deadline: String(deadline || "Ouvert").trim(),
        publishedAt: "Aujourd'hui",
        contractType: String(contractType || "CDI").trim(),
        salaryOrStipend: salaryOrStipend ? String(salaryOrStipend).trim() : "Selon profil",
        degreeRequired: degreeRequired ? String(degreeRequired).trim() : "Non spécifié",
        description: String(description).trim(),
        requirements: reqArray.length > 0 ? reqArray : ["Dossier de candidature complet"],
        whatsAppContact: String(whatsAppContact || "237699001122").trim(),
        isHot: true,
        ownerUid: authUser.uid,
        authorEmail: authUser.email,
        status: "active",
        isVerifiedCompany: true,
        createdAt: new Date().toISOString(),
      };

      opportunitiesStore.unshift(newOpp);

      const basePayload = {
        title: newOpp.title,
        organization: newOpp.organization,
        type: newOpp.type,
        location: newOpp.location,
        deadline: newOpp.deadline,
        contract_type: newOpp.contractType,
        salary_or_stipend: newOpp.salaryOrStipend,
        degree_required: newOpp.degreeRequired,
        description: newOpp.description,
        requirements: newOpp.requirements,
        whatsapp_contact: newOpp.whatsAppContact,
        is_hot: true,
        author_email: authUser.email || null,
        created_at: newOpp.createdAt,
      };

      let dbRes = await insertIntoSupabase("opportunities", {
        ...basePayload,
        sector: newOpp.sector,
        owner_uid: authUser.uid,
        status: "active",
      });

      if (!dbRes.ok && dbRes.error && /sector|owner_uid|status/i.test(dbRes.error)) {
        dbRes = await insertIntoSupabase("opportunities", basePayload);
      }

      const notifSummary = `${newOpp.organization} · ${newOpp.location} (${newOpp.contractType})`;
      notificationsStore.unshift({
        id: `notif-${Date.now()}`,
        title: newOpp.title,
        category: newOpp.type === "Concours" ? "Concours" : "Annonce Emploi",
        summary: notifSummary,
        date: new Date().toISOString(),
        read: false,
      });

      insertIntoSupabase("notifications", {
        title: newOpp.title,
        category: newOpp.type === "Concours" ? "Concours" : "Annonce Emploi",
        summary: notifSummary,
        is_read: false,
        created_at: new Date().toISOString(),
      }).catch(() => {});

      const shouldSendPush = req.body.sendPush !== false;
      let pushSentCount = 0;
      if (shouldSendPush) {
        const pushRes = await sendPushBroadcast({
          title: `Nouvelle offre (${newOpp.type}) : ${newOpp.title}`,
          body: notifSummary,
          url: "/#/annonces-concours",
        }).catch(() => ({ sent: 0, failed: 0 }));
        pushSentCount = pushRes.sent;
      }

      res.status(201).json({
        success: true,
        message: "Opportunité publiée avec succès.",
        persistedInSupabase: dbRes.ok,
        pushSentCount,
        opportunity: newOpp,
      });
    } catch (err) {
      console.error("Error in POST /api/opportunities:", err);
      res.status(500).json({
        success: false,
        message: "Erreur lors de la publication de l'opportunité.",
      });
    }
  });

  app.patch(
    "/api/company/opportunities/:id",
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const authUser = req.authUser!;
      const oppId = String(req.params.id);
      const { status } = req.body;

      if (status !== "active" && status !== "paused") {
        return res.status(400).json({ success: false, message: "Statut invalide." });
      }

      const memIdx = opportunitiesStore.findIndex((o) => o.id === oppId);
      if (memIdx !== -1) {
        const opp = opportunitiesStore[memIdx];
        const owns =
          opp.ownerUid === authUser.uid ||
          (opp.authorEmail &&
            authUser.email &&
            opp.authorEmail.toLowerCase() === authUser.email.toLowerCase());
        if (!owns && !isSuperAdminUser(authUser)) {
          return res.status(403).json({ success: false, message: "Action non autorisée." });
        }
        opportunitiesStore[memIdx] = { ...opp, status };
      }

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: existing } = await supabase
          .from("opportunities")
          .select("id, owner_uid, author_email")
          .eq("id", oppId)
          .single();
        if (existing) {
          const ownsDb =
            existing.owner_uid === authUser.uid ||
            (existing.author_email &&
              authUser.email &&
              String(existing.author_email).toLowerCase() === authUser.email.toLowerCase());
          if (!ownsDb && !isSuperAdminUser(authUser)) {
            return res.status(403).json({ success: false, message: "Action non autorisée." });
          }
          await supabase.from("opportunities").update({ status }).eq("id", oppId);
        }
      }

      res.json({ success: true, status });
    }
  );

  app.delete(
    "/api/company/opportunities/:id",
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const authUser = req.authUser!;
      const oppId = String(req.params.id);

      const memIdx = opportunitiesStore.findIndex((o) => o.id === oppId);
      if (memIdx !== -1) {
        const opp = opportunitiesStore[memIdx];
        const owns =
          opp.ownerUid === authUser.uid ||
          (opp.authorEmail &&
            authUser.email &&
            opp.authorEmail.toLowerCase() === authUser.email.toLowerCase());
        if (!owns && !isSuperAdminUser(authUser)) {
          return res.status(403).json({ success: false, message: "Action non autorisée." });
        }
        opportunitiesStore.splice(memIdx, 1);
      }

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: existing } = await supabase
          .from("opportunities")
          .select("id, owner_uid, author_email")
          .eq("id", oppId)
          .single();
        if (existing) {
          const ownsDb =
            existing.owner_uid === authUser.uid ||
            (existing.author_email &&
              authUser.email &&
              String(existing.author_email).toLowerCase() === authUser.email.toLowerCase());
          if (!ownsDb && !isSuperAdminUser(authUser)) {
            return res.status(403).json({ success: false, message: "Action non autorisée." });
          }
          await supabase.from("opportunities").delete().eq("id", oppId);
        }
      }

      res.json({ success: true });
    }
  );

  // 3. Demandes Entreprises (Recruitment / Interns Needs)
  app.get("/api/demandes-entreprises", async (_req, res) => {
    const dbRes = await selectFromSupabase("employer_requests", "created_at", 100);
    if (dbRes.ok && dbRes.data && dbRes.data.length > 0) {
      return res.json({ success: true, source: "supabase", requests: dbRes.data });
    }
    res.json({ success: true, source: "memory", requests: employerRequestsStore });
  });

  app.post(
    "/api/demandes-entreprises",
    upload.single("descriptionFile"),
    async (req, res) => {
      try {
        const {
          companyName,
          contactPerson,
          phoneWhatsApp,
          email,
          location,
          needType,
          jobTitle,
          requiredSkills,
          yearsExperience,
          positionsCount,
          startDate,
          salaryBudget,
        } = req.body;

        if (!companyName || !contactPerson || !phoneWhatsApp || !jobTitle) {
          return res.status(400).json({
            success: false,
            message:
              "Champs obligatoires manquants : Nom entreprise, Contact, Téléphone/WhatsApp, Poste recherché.",
          });
        }

        const descriptionFile = req.file;

        const newRequest: EmployerRequest = {
          id: `req-${Date.now()}`,
          companyName: String(companyName).trim(),
          contactPerson: String(contactPerson).trim(),
          phoneWhatsApp: String(phoneWhatsApp).trim(),
          email: email ? String(email).trim() : "",
          location: String(location || "Cameroun").trim(),
          needType: (needType || "Recrutement (CDI/CDD)") as EmployerRequest["needType"],
          jobTitle: String(jobTitle).trim(),
          requiredSkills: String(requiredSkills || "Non spécifié").trim(),
          yearsExperience: String(yearsExperience || "1-2 ans").trim(),
          positionsCount: parseInt(positionsCount as string) || 1,
          startDate: String(startDate || "Dès que possible").trim(),
          salaryBudget: salaryBudget ? String(salaryBudget).trim() : undefined,
          descriptionFileName: descriptionFile ? descriptionFile.originalname : undefined,
          createdAt: new Date().toISOString(),
          status: "Reçue",
        };

        employerRequestsStore.unshift(newRequest);

        // Persist in Supabase
        const sbInsert = await insertIntoSupabase("employer_requests", {
          external_id: newRequest.id,
          company_name: newRequest.companyName,
          contact_person: newRequest.contactPerson,
          phone_whatsapp: newRequest.phoneWhatsApp,
          email: newRequest.email || null,
          location: newRequest.location,
          need_type: newRequest.needType,
          job_title: newRequest.jobTitle,
          required_skills: newRequest.requiredSkills,
          years_experience: newRequest.yearsExperience,
          positions_count: newRequest.positionsCount,
          start_date: newRequest.startDate,
          salary_budget: newRequest.salaryBudget || null,
          description_file_path: newRequest.descriptionFileName || null,
          status: newRequest.status,
          created_at: newRequest.createdAt,
        });

        // Auto-publish notification
        const notifTitle = `Nouvelle Offre : ${newRequest.jobTitle} chez ${newRequest.companyName}`;
        const notifSummary = `Recherche de ${newRequest.positionsCount} poste(s) (${newRequest.needType}) à ${newRequest.location}. Compétences : ${newRequest.requiredSkills}.`;
        notificationsStore.unshift({
          id: `notif-${Date.now()}`,
          title: notifTitle,
          category: "Annonce Emploi",
          summary: notifSummary,
          date: new Date().toISOString(),
          read: false,
        });

        await insertIntoSupabase("notifications", {
          title: notifTitle,
          category: "Annonce Emploi",
          summary: notifSummary,
          is_read: false,
          created_at: new Date().toISOString(),
        });

        // Real Email Notification via Resend / SMTP
        const emailRes = await sendEmployerRequestNotification({
          requestId: newRequest.id,
          companyName: newRequest.companyName,
          contactPerson: newRequest.contactPerson,
          phoneWhatsApp: newRequest.phoneWhatsApp,
          email: newRequest.email,
          location: newRequest.location,
          needType: newRequest.needType,
          jobTitle: newRequest.jobTitle,
          positionsCount: newRequest.positionsCount,
          startDate: newRequest.startDate,
          salaryBudget: newRequest.salaryBudget,
          requiredSkills: newRequest.requiredSkills,
          descriptionFile,
        });

        sendBroadcastNotificationEmail({
          title: notifTitle,
          category: "Annonce Emploi",
          summary: notifSummary,
          recipientEmails: Array.from(alertSubscribersStore),
        }).catch((err) => console.error("Error broadcasting employer request email:", err));

        const waText = `*NOUVELLE DEMANDE DE RECRUTEMENT - MBOKO JOBS*\n\nEntreprise : ${newRequest.companyName}\nContact : ${newRequest.contactPerson}\nWhatsApp : ${newRequest.phoneWhatsApp}\nEmail : ${newRequest.email}\nLocalisation : ${newRequest.location}\n\nType de besoin : ${newRequest.needType}\nPoste : ${newRequest.jobTitle}\nNombre de postes : ${newRequest.positionsCount}\nDébut souhaité : ${newRequest.startDate}\nBudget/Salaire : ${newRequest.salaryBudget || "Non renseigné"}\nCompétences requises : ${newRequest.requiredSkills}`;
        const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;

        res.status(201).json({
          success: true,
          message: "Demande de recrutement enregistrée et transmise à l'équipe Mboko Jobs.",
          request: newRequest,
          persistedInSupabase: sbInsert.ok,
          emailDelivered: emailRes.success,
          whatsAppUrl,
          adminEmail: MBOKO_ADMIN_EMAIL,
        });
      } catch (error) {
        console.error("Error in POST /api/demandes-entreprises:", error);
        res.status(500).json({
          success: false,
          message: "Erreur lors du traitement de la demande entreprise.",
        });
      }
    }
  );

  // 4. Visibilité (Company Mini-Sites Showcase)
  app.get("/api/visibilite", async (_req, res) => {
    const dbRes = await selectFromSupabase("mini_sites", "created_at", 100);
    const dbSites: CompanyMiniSite[] =
      dbRes.ok && dbRes.data
        ? dbRes.data.map((s: any) => ({
            id: s.id,
            slug: s.slug,
            companyName: s.company_name,
            domain: s.domain_activity,
            description: s.description,
            logoUrl:
              s.logo_url ||
              "/assets/images/mboko_jobs_logo_1785221201633.jpg",
            photos: Array.isArray(s.photos_urls) ? s.photos_urls : [],
            phone: s.phone,
            whatsApp: s.whatsapp || s.phone,
            email: s.email,
            location: s.location,
            isVerified: Boolean(s.is_verified),
            createdAt: s.created_at,
            openPositions: Array.isArray(s.open_positions) ? s.open_positions : [],
          }))
        : [];

    const mergedMap = new Map<string, CompanyMiniSite>();
    dbSites.forEach((s) => mergedMap.set(s.slug, s));
    miniSitesStore.forEach((s) => {
      if (!mergedMap.has(s.slug)) mergedMap.set(s.slug, s);
    });

    res.json({ success: true, miniSites: Array.from(mergedMap.values()) });
  });

  app.get("/api/visibilite/:slug", async (req, res) => {
    let site = miniSitesStore.find((s) => s.slug === req.params.slug);

    if (!site) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = await supabase
          .from("mini_sites")
          .select("*")
          .eq("slug", req.params.slug)
          .single();
        if (data) {
          site = {
            id: data.id,
            slug: data.slug,
            companyName: data.company_name,
            domain: data.domain_activity,
            description: data.description,
            logoUrl: data.logo_url || "",
            photos: Array.isArray(data.photos_urls) ? data.photos_urls : [],
            phone: data.phone,
            whatsApp: data.whatsapp || data.phone,
            email: data.email,
            location: data.location,
            isVerified: Boolean(data.is_verified),
            createdAt: data.created_at,
            openPositions: Array.isArray(data.open_positions) ? data.open_positions : [],
          };
        }
      }
    }

    if (!site) {
      return res.status(404).json({ success: false, message: "Mini-site introuvable." });
    }
    res.json({ success: true, miniSite: site });
  });

  app.post("/api/visibilite", async (req, res) => {
    try {
      const { companyName, domain, description, phone, whatsApp, email, location, logoUrl, photos, slug: customSlug } =
        req.body;

      if (!companyName || !domain || !phone || !email) {
        return res.status(400).json({
          success: false,
          message: "Veuillez remplir les informations principales de votre entreprise.",
        });
      }

      const slug =
        customSlug ||
        companyName
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "") +
          "-" +
          Math.floor(Math.random() * 1000);

      const newMiniSite: CompanyMiniSite = {
        id: `ms-${Date.now()}`,
        slug,
        companyName: String(companyName).trim(),
        domain: String(domain).trim(),
        description: String(description || "Entreprise partenaire certifiée Mboko Jobs.").trim(),
        logoUrl:
          logoUrl ||
          "/assets/images/mboko_jobs_logo_1785221201633.jpg",
        photos:
          Array.isArray(photos) && photos.length > 0
            ? photos
            : [
                "/assets/images/cameroon_office_team_1797261938820.jpg",
              ],
        phone: String(phone).trim(),
        whatsApp: String(whatsApp || phone).replace(/\s+/g, ""),
        email: String(email).trim(),
        location: String(location || "Cameroun").trim(),
        isVerified: true,
        createdAt: new Date().toISOString().split("T")[0],
        openPositions: [],
      };

      miniSitesStore.unshift(newMiniSite);
      statsStore.partnerCompanies += 1;

      const sbInsert = await insertIntoSupabase("mini_sites", {
        slug: newMiniSite.slug,
        company_name: newMiniSite.companyName,
        domain_activity: newMiniSite.domain,
        description: newMiniSite.description,
        logo_url: newMiniSite.logoUrl,
        photos_urls: newMiniSite.photos,
        phone: newMiniSite.phone,
        whatsapp: newMiniSite.whatsApp,
        email: newMiniSite.email,
        location: newMiniSite.location,
        is_verified: true,
        open_positions: [],
        created_at: new Date().toISOString(),
      });

      const waMsg = `Bonjour Mboko Jobs !\nJe souhaite valider la mise en ligne de mon mini-site entreprise :\nNom : ${newMiniSite.companyName}\nSecteur : ${newMiniSite.domain}\nVille : ${newMiniSite.location}\nTél : ${newMiniSite.phone}\n\nURL générée : /entreprise/${slug}`;
      const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMsg)}`;

      res.status(201).json({
        success: true,
        message: "Votre mini-site a été créé et enregistré avec succès.",
        persistedInSupabase: sbInsert.ok,
        miniSite: newMiniSite,
        whatsAppUrl,
      });
    } catch (error) {
      console.error("Error in POST /api/visibilite:", error);
      res.status(500).json({
        success: false,
        message: "Erreur lors de la création du mini-site.",
      });
    }
  });

  // 5. Events Endpoints
  app.get("/api/evenements", (_req, res) => {
    res.json({ success: true, events: eventsStore });
  });

  app.post("/api/evenements/inscription", async (req, res) => {
    const { eventId, fullName, email, phone, profileType } = req.body;
    if (!eventId || !fullName || !phone) {
      return res.status(400).json({
        success: false,
        message: "Nom et téléphone obligatoires pour l'inscription.",
      });
    }

    const registration: EventRegistration = {
      id: `reg-${Date.now()}`,
      eventId,
      fullName: String(fullName).trim(),
      email: email ? String(email).trim() : "",
      phone: String(phone).trim(),
      profileType: profileType || "Candidat",
    };

    eventRegistrationsStore.push(registration);

    const evt = eventsStore.find((e) => e.id === eventId);
    if (evt) {
      evt.registeredCount += 1;
    }

    const sbInsert = await insertIntoSupabase("event_registrations", {
      event_id: eventId,
      full_name: registration.fullName,
      email: registration.email || null,
      phone: registration.phone,
      profile_type: registration.profileType,
      created_at: new Date().toISOString(),
    });

    sendEventRegistrationNotification({
      eventTitle: evt ? evt.title : "Événement Recrutement",
      fullName: registration.fullName,
      phone: registration.phone,
      email: registration.email,
      profileType: registration.profileType,
    }).catch((err) => console.error("Event notification email error:", err));

    const waText = `Bonjour Mboko Jobs !\nJe confirme mon inscription à l'événement : *${evt ? evt.title : "Événement Recrutement"}*\n\nNom : ${registration.fullName}\nTél : ${registration.phone}\nEmail : ${registration.email}`;
    const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;

    res.json({
      success: true,
      persistedInSupabase: sbInsert.ok,
      message: "Inscription enregistrée avec succès.",
      whatsAppUrl,
    });
  });

  app.post("/api/evenements/proposer", async (req, res) => {
    const {
      companyName,
      contactPerson,
      phoneWhatsApp,
      email,
      eventDate,
      eventType,
      targetProfiles,
      expectedParticipants,
      description,
    } = req.body;

    if (!companyName || !contactPerson || !phoneWhatsApp) {
      return res.status(400).json({
        success: false,
        message: "Nom de l'entreprise, contact et téléphone obligatoires.",
      });
    }

    const proposal: EventProposal = {
      id: `prop-${Date.now()}`,
      companyName: String(companyName).trim(),
      contactPerson: String(contactPerson).trim(),
      phoneWhatsApp: String(phoneWhatsApp).trim(),
      email: email ? String(email).trim() : "",
      eventDate: eventDate || "",
      eventType: eventType || "Job Dating Présentiel",
      targetProfiles: targetProfiles || "",
      expectedParticipants: parseInt(expectedParticipants) || 20,
      description: description || "",
      createdAt: new Date().toISOString(),
    };

    eventProposalsStore.push(proposal);

    const sbInsert = await insertIntoSupabase("event_proposals", {
      company_name: proposal.companyName,
      contact_person: proposal.contactPerson,
      phone_whatsapp: proposal.phoneWhatsApp,
      email: proposal.email || null,
      event_date: proposal.eventDate,
      event_type: proposal.eventType,
      target_profiles: proposal.targetProfiles,
      expected_participants: proposal.expectedParticipants,
      description: proposal.description,
      created_at: proposal.createdAt,
    });

    const waMsg = `*PROPOSITION D'ÉVÉNEMENT RECRUTEMENT*\nEntreprise : ${proposal.companyName}\nContact : ${proposal.contactPerson}\nTél : ${proposal.phoneWhatsApp}\nDate souhaitée : ${proposal.eventDate}\nProfils recherchés : ${proposal.targetProfiles}`;
    const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMsg)}`;

    res.status(201).json({
      success: true,
      persistedInSupabase: sbInsert.ok,
      message: "Votre proposition d'événement a été enregistrée. Notre équipe vous contactera sous 24h.",
      whatsAppUrl,
    });
  });

  // 6. Services Endpoints
  app.get("/api/services", (_req, res) => {
    res.json({ success: true, services: initialServices });
  });

  app.post("/api/services/commander", async (req, res) => {
    const { serviceTitle, fullName, phone, email, details } = req.body;
    if (!serviceTitle || !fullName || !phone) {
      return res.status(400).json({
        success: false,
        message: "Service, nom complet et téléphone sont obligatoires.",
      });
    }

    const sbInsert = await insertIntoSupabase("service_orders", {
      service_title: String(serviceTitle).trim(),
      full_name: String(fullName).trim(),
      phone: String(phone).trim(),
      email: email ? String(email).trim() : null,
      details: details ? String(details).trim() : null,
      status: "Enregistrée",
      created_at: new Date().toISOString(),
    });

    await sendServiceOrderNotification({
      serviceTitle: String(serviceTitle).trim(),
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      email: email ? String(email).trim() : undefined,
      details: details ? String(details).trim() : undefined,
    }).catch((err) => console.error("Service order email error:", err));

    const waMessage = `*COMMANDE DE SERVICE MBOKO JOBS*\n\nService : ${serviceTitle}\nNom : ${fullName}\nTél/WhatsApp : ${phone}\nEmail : ${email || "Non fourni"}\nPrécisions : ${details || "Aucune"}`;
    const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;

    res.json({
      success: true,
      persistedInSupabase: sbInsert.ok,
      message: `Commande enregistrée pour "${serviceTitle}". Vous pouvez finaliser directement avec un conseiller sur WhatsApp.`,
      whatsAppUrl,
    });
  });

  // 7. Practical Advice / Articles
  app.get("/api/conseils", (_req, res) => {
    res.json({ success: true, articles: initialArticles });
  });

  app.get("/api/conseils/:slug", (req, res) => {
    const article = initialArticles.find((a) => a.slug === req.params.slug);
    if (!article) {
      return res.status(404).json({ success: false, message: "Article non trouvé." });
    }
    res.json({ success: true, article });
  });

  // 8. Career & CV Assistant
  app.post("/api/ai/career-advice", async (req, res) => {
    try {
      const { userQuery, candidateProfile } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.json({
          success: true,
          advice: `**Conseil Express Mboko Jobs** :\n\n- **1. CV concis & percutant** : Limitez votre CV à 1 page synthétique avec des réalisations chiffrées.\n- **2. Postulez en direct** : Utilisez le formulaire de la page **Admission** de Mboko Jobs pour être transmis directement aux recruteurs au Cameroun.\n- **3. Préparation d'entretien** : Entraînez-vous à présenter votre parcours en 90 secondes (Nom, diplôme, compétences clés et ce que vous apportez à l'entreprise).`,
        });
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `Tu es l'expert RH et conseiller carrière senior de "Mboko Jobs", la plateforme référence pour l'emploi au Cameroun et en Afrique.
      L'utilisateur te demande : "${userQuery || "Comment réussir mon recrutement au Cameroun ?"}"
      Profil candidat potentiel : ${candidateProfile || "Jeune diplômé ou professionnel en recherche de postes"}.
      
      Fournis une réponse professionnelle, claire et bien structurée en français (avec des puces et du gras). Inclus des conseils pratiques applicables immédiatement pour le marché de l'emploi au Cameroun (Yaoundé, Douala, Garoua, Bafoussam), et mentionne comment les services de Mboko Jobs (rédaction de CV, mini-sites entreprise, admission) peuvent l'aider.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      res.json({
        success: true,
        advice: response.text,
      });
    } catch (error) {
      console.error("Error in Gemini AI endpoint:", error);
      res.json({
        success: true,
        advice: `**Conseil Mboko Jobs** : Mettez en valeur vos compétences opérationnelles, gardez un CV structuré en PDF, et contactez-nous directement via l'onglet **Admission** ou sur WhatsApp (+1 289 630 1143) pour un accompagnement sur-mesure.`,
      });
    }
  });

  return app;
}

export const app = createApiApp();
export default app;

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  // ==========================================
  // VITE / STATIC SERVING WITH FAST CACHE HEADERS
  // ==========================================
  // Serve optimized images directly with fast caching in both dev and production
  app.use(
    "/assets/images",
    express.static(path.join(process.cwd(), "public", "assets", "images"), {
      maxAge: "7d",
      etag: true,
      lastModified: true,
      setHeaders: (res) => {
        res.setHeader("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
      },
    })
  );

  if (process.env.NODE_ENV !== "production") {
    const enableHmr = process.env.ENABLE_HMR === "true";
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: enableHmr,
        watch: enableHmr ? {} : null,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(
      express.static(distPath, {
        etag: true,
        lastModified: true,
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (base === "index.html" || base === "sw.js" || base === "manifest.webmanifest") {
            res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
          } else if (filePath.includes(`${path.sep}assets${path.sep}images${path.sep}`)) {
            res.setHeader("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else {
            res.setHeader("Cache-Control", "public, max-age=86400");
          }
        },
      })
    );
    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Mboko Jobs Server] Running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
