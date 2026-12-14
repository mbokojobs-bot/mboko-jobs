import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import {
  initialMiniSites,
  initialEvents,
  initialServices,
  initialArticles,
  initialStats,
} from "./src/data/mockData";
import {
  CandidateApplication,
  EmployerRequest,
  CompanyMiniSite,
  RecruitmentEvent,
  EventRegistration,
  EventProposal,
} from "./src/types";
import {
  sendCandidateConfirmationEmail,
  sendAdminApplicationNotification,
  sendAdminContactNotification,
  sendEmployerRequestNotification,
  sendServiceOrderNotification,
  sendEventRegistrationNotification,
  sendBroadcastNotificationEmail,
} from "./src/server/emailService";
import {
  insertIntoSupabase,
  selectFromSupabase,
  getSupabaseClient,
  hasSupabaseAdminKey,
} from "./src/server/supabaseClient";

dotenv.config();

const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 },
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

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Health & Integration Diagnostics (no secrets exposed)
  app.get("/api/health", (_req, res) => {
    res.json({
      success: true,
      status: "ok",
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

  app.post("/api/notifications/publish", async (req, res) => {
    try {
      const { title, category, summary, linkUrl } = req.body;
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

      res.status(201).json({
        success: true,
        message: "Notification publiée et diffusée aux abonnés.",
        notification: newNotif,
        recipientsCount: subscribersList.length,
      });
    } catch (err) {
      console.error("Error in /api/notifications/publish:", err);
      res.status(500).json({
        success: false,
        message: "Erreur lors de la publication de la notification.",
      });
    }
  });

  // Opportunities API (Jobs, Internships, Concours, Scholarships)
  app.get("/api/opportunities", async (_req, res) => {
    const dbRes = await selectFromSupabase("opportunities", "created_at", 100);
    const dbOpps =
      dbRes.ok && dbRes.data
        ? dbRes.data.map((o: any) => ({
            id: o.id,
            title: o.title,
            organization: o.organization,
            type: o.type,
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
          }))
        : [];

    res.json({
      success: true,
      opportunities: [...opportunitiesStore, ...dbOpps],
    });
  });

  app.post("/api/opportunities", async (req, res) => {
    try {
      const {
        title,
        organization,
        type,
        location,
        deadline,
        contractType,
        salaryOrStipend,
        degreeRequired,
        description,
        requirements,
        whatsAppContact,
        authorEmail,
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
        createdAt: new Date().toISOString(),
      };

      opportunitiesStore.unshift(newOpp);

      const dbRes = await insertIntoSupabase("opportunities", {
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
        author_email: authorEmail || null,
        created_at: newOpp.createdAt,
      });

      const notifSummary = `${newOpp.organization} • ${newOpp.location} (${newOpp.contractType})`;
      notificationsStore.unshift({
        id: `notif-${Date.now()}`,
        title: newOpp.title,
        category: newOpp.type === "Concours" ? "Concours" : "Annonce Emploi",
        summary: notifSummary,
        date: new Date().toISOString(),
        read: false,
      });

      res.status(201).json({
        success: true,
        message: "Opportunité publiée avec succès.",
        persistedInSupabase: dbRes.ok,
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
              "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=300&auto=format&fit=crop&q=80",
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
          "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=300&auto=format&fit=crop&q=80",
        photos:
          Array.isArray(photos) && photos.length > 0
            ? photos
            : [
                "https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&auto=format&fit=crop&q=80",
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

  // ==========================================
  // VITE / STATIC SERVING
  // ==========================================
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Mboko Jobs Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
