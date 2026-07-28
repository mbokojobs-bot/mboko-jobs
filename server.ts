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
  initialStats 
} from "./src/data/mockData";
import { 
  CandidateApplication, 
  EmployerRequest, 
  CompanyMiniSite, 
  RecruitmentEvent, 
  EventRegistration, 
  EventProposal 
} from "./src/types";
import { sendCandidateConfirmationEmail } from "./src/server/emailService";

dotenv.config();

// Multer memory storage for PDF & image file uploads
const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  storage: multer.memoryStorage(),
});

// In-memory data repositories initialized with seed data
let applicationsStore: CandidateApplication[] = [
  {
    id: 'app-demo-1',
    fullName: 'Jean-Marc Nkongho',
    phone: '+237 6 99 11 22 33',
    email: 'jeanmarc.nkongho@gmail.com',
    cityCountry: 'Yaoundé, Cameroun',
    domain: 'Comptabilité & Finance',
    educationLevel: 'Licence Pro',
    experienceLevel: '2 ans',
    contractType: 'CDI',
    cvFileName: 'CV_JeanMarc_Nkongho.pdf',
    message: 'Je cherche une opportunité stimulante dans une PME dynamique.',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    status: 'Transmis aux entreprises'
  },
  {
    id: 'app-demo-2',
    fullName: 'Vanessa Mballa',
    phone: '+237 6 77 88 99 00',
    email: 'vanessa.mballa@yahoo.fr',
    cityCountry: 'Douala, Cameroun',
    domain: 'Marketing Digital & Community Management',
    educationLevel: 'Master 1',
    experienceLevel: '1 an',
    contractType: 'CDD',
    cvFileName: 'CV_Vanessa_CM.pdf',
    message: 'Disponible immédiatement.',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    status: 'Reçu'
  }
];

let employerRequestsStore: EmployerRequest[] = [
  {
    id: 'req-demo-1',
    companyName: 'Boulangerie Moderne Yaoundé',
    contactPerson: 'Mme Claire Fondjo',
    phoneWhatsApp: '+237 6 55 44 33 22',
    email: 'rh@boulangeriemoderne.cm',
    location: 'Awae, Yaoundé',
    needType: 'Recrutement (CDI/CDD)',
    jobTitle: 'Gestionnaire de Caisse et Stocks',
    requiredSkills: 'Rigueur, maîtrise de l\'outil informatique, gestion de caisse',
    yearsExperience: '1-2 ans',
    positionsCount: 2,
    startDate: 'Immédiate',
    salaryBudget: '120 000 - 150 000 FCFA',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    status: 'Diffusion en cours'
  }
];

let miniSitesStore: CompanyMiniSite[] = [...initialMiniSites];
let eventsStore: RecruitmentEvent[] = [...initialEvents];
let eventRegistrationsStore: EventRegistration[] = [];
let eventProposalsStore: EventProposal[] = [];
let statsStore = { ...initialStats };

const MBOKO_WHATSAPP_NUMBER = '12896301143'; // +1 (289) 630 1143
const MBOKO_ADMIN_EMAIL = 'mbokojobs@gmail.com';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // ==========================================
  // API ROUTES
  // ==========================================

  // 1. Stats Endpoint
  app.get('/api/stats', (req, res) => {
    res.json({
      success: true,
      stats: {
        ...statsStore,
        cvsProcessed: statsStore.cvsProcessed + applicationsStore.length,
        partnerCompanies: statsStore.partnerCompanies + miniSitesStore.length,
      }
    });
  });

  // 2. Admission Endpoint (CV Submission)
  app.get('/api/admission', (req, res) => {
    res.json({ success: true, applications: applicationsStore });
  });

  app.post('/api/admission', upload.fields([
    { name: 'cvFile', maxCount: 1 },
    { name: 'coverLetterFile', maxCount: 1 }
  ]), (req, res) => {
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
        message
      } = req.body;

      if (!fullName || !phone || !email || !domain) {
        return res.status(400).json({ 
          success: false, 
          message: 'Veuillez remplir tous les champs obligatoires (Nom, Téléphone, Email, Domaine).' 
        });
      }

      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const cvFile = files?.['cvFile']?.[0];
      const coverLetterFile = files?.['coverLetterFile']?.[0];

      const newApplication: CandidateApplication = {
        id: `app-${Date.now()}`,
        fullName,
        phone,
        email,
        cityCountry: cityCountry || 'Cameroun',
        domain,
        educationLevel: educationLevel || 'Non spécifié',
        experienceLevel: experienceLevel || 'Débutant',
        contractType: contractType || 'CDI',
        cvFileName: cvFile ? cvFile.originalname : 'CV_Depose.pdf',
        coverLetterFileName: coverLetterFile ? coverLetterFile.originalname : undefined,
        message,
        createdAt: new Date().toISOString(),
        status: 'Reçu'
      };

      applicationsStore.unshift(newApplication);
      statsStore.cvsProcessed += 1;

      // Format WhatsApp Pre-filled message link for immediate submission confirmation
      const waMessage = `Bonjour Mboko Jobs !\nJe viens de déposer mon CV sur le site.\n\n👤 *Nom* : ${fullName}\n📱 *Tel* : ${phone}\n📧 *Email* : ${email}\n📍 *Ville* : ${cityCountry}\n🎯 *Domaine* : ${domain}\n💼 *Contrat* : ${contractType}\n\nMerci de valider ma candidature !`;
      const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;

      // Send automated confirmation email using Nodemailer
      sendCandidateConfirmationEmail({
        candidateEmail: email,
        candidateName: fullName,
        domain,
        applicationId: newApplication.id
      }).catch((err) => console.error('Error triggering candidate confirmation email:', err));

      res.status(201).json({
        success: true,
        message: 'Votre CV a été déposé avec succès dans la base de données Mboko Jobs ! Un email de confirmation automatique a été envoyé.',
        application: newApplication,
        whatsAppUrl,
        adminEmail: MBOKO_ADMIN_EMAIL
      });
    } catch (error: any) {
      console.error('Error in POST /api/admission:', error);
      res.status(500).json({ success: false, message: 'Erreur lors de l\'enregistrement de la candidature.' });
    }
  });

  // Generic Email sending API endpoint using Nodemailer
  app.post('/api/send-email', async (req, res) => {
    try {
      const { to, subject, recipientName, domain, message } = req.body;

      if (!to) {
        return res.status(400).json({ success: false, message: 'L\'adresse destinataire (to) est obligatoire.' });
      }

      const result = await sendCandidateConfirmationEmail({
        candidateEmail: to,
        candidateName: recipientName || 'Candidat',
        domain: domain || 'Général',
        applicationId: `ref-${Math.floor(100000 + Math.random() * 900000)}`
      });

      if (result.success) {
        res.json({ success: true, message: 'Email envoyé avec succès via Nodemailer !', messageId: result.messageId });
      } else {
        res.status(500).json({ success: false, message: 'Erreur d\'envoi Nodemailer.', error: result.error });
      }
    } catch (err: any) {
      console.error('Error in /api/send-email route:', err);
      res.status(500).json({ success: false, message: 'Erreur serveur lors de l\'envoi de l\'email.' });
    }
  });

  // 3. Demandes Entreprises (Recruitment / Interns Needs)
  app.get('/api/demandes-entreprises', (req, res) => {
    res.json({ success: true, requests: employerRequestsStore });
  });

  app.post('/api/demandes-entreprises', upload.single('descriptionFile'), (req, res) => {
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
        salaryBudget
      } = req.body;

      if (!companyName || !contactPerson || !phoneWhatsApp || !jobTitle) {
        return res.status(400).json({ 
          success: false, 
          message: 'Champs obligatoires manquants : Nom entreprise, Contact, Téléphone/WhatsApp, Poste recherché.' 
        });
      }

      const descriptionFile = req.file;

      const newRequest: EmployerRequest = {
        id: `req-${Date.now()}`,
        companyName,
        contactPerson,
        phoneWhatsApp,
        email,
        location: location || 'Cameroun',
        needType: needType || 'Recrutement (CDI/CDD)',
        jobTitle,
        requiredSkills: requiredSkills || 'Non spécifié',
        yearsExperience: yearsExperience || '1-2 ans',
        positionsCount: parseInt(positionsCount as string) || 1,
        startDate: startDate || 'Dès que possible',
        salaryBudget,
        descriptionFileName: descriptionFile ? descriptionFile.originalname : undefined,
        createdAt: new Date().toISOString(),
        status: 'Reçue'
      };

      employerRequestsStore.unshift(newRequest);

      // Format WhatsApp Message for instant WhatsApp Client Desk Dispatch
      const waText = `*NOUVELLE DEMANDE DE RECRUTEMENT - MBOKO JOBS*\n\n🏢 *Entreprise* : ${companyName}\n👤 *Contact* : ${contactPerson}\n📱 *WhatsApp* : ${phoneWhatsApp}\n📧 *Email* : ${email}\n📍 *Localisation* : ${location}\n\n📌 *Type de besoin* : ${needType}\n🎯 *Poste* : ${jobTitle}\n👥 *Nombre de postes* : ${positionsCount || 1}\n⏱️ *Début souhaité* : ${startDate}\n💰 *Budget/Salaire* : ${salaryBudget || 'Non renseigné'}\n🛠️ *Compétences requis* : ${requiredSkills}\n\nMerci de calibrer ce besoin avec notre équipe RH.`;
      const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;

      console.log(`[EMAIL DISPATCH SIMULATION] Sent employer request to ${MBOKO_ADMIN_EMAIL}:`, {
        company: companyName,
        jobTitle,
        contactPerson,
        phoneWhatsApp
      });

      res.status(201).json({
        success: true,
        message: 'Demande de recrutement enregistrée avec succès.',
        request: newRequest,
        whatsAppUrl,
        adminEmail: MBOKO_ADMIN_EMAIL
      });
    } catch (error: any) {
      console.error('Error in POST /api/demandes-entreprises:', error);
      res.status(500).json({ success: false, message: 'Erreur lors du traitement de la demande entreprise.' });
    }
  });

  // 4. Visibilité (Company Mini-Sites Showcase)
  app.get('/api/visibilite', (req, res) => {
    res.json({ success: true, miniSites: miniSitesStore });
  });

  app.get('/api/visibilite/:slug', (req, res) => {
    const site = miniSitesStore.find(s => s.slug === req.params.slug);
    if (!site) {
      return res.status(404).json({ success: false, message: 'Mini-site introuvable.' });
    }
    res.json({ success: true, miniSite: site });
  });

  app.post('/api/visibilite', (req, res) => {
    try {
      const {
        companyName,
        domain,
        description,
        phone,
        whatsApp,
        email,
        location,
        logoUrl,
        photos
      } = req.body;

      if (!companyName || !domain || !phone || !email) {
        return res.status(400).json({ 
          success: false, 
          message: 'Veuillez remplir les informations principales de votre entreprise.' 
        });
      }

      const slug = companyName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '') + '-' + Math.floor(Math.random() * 1000);

      const newMiniSite: CompanyMiniSite = {
        id: `ms-${Date.now()}`,
        slug,
        companyName,
        domain,
        description: description || 'Entreprise partenaire certifiée Mboko Jobs.',
        logoUrl: logoUrl || 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=300&auto=format&fit=crop&q=80',
        photos: Array.isArray(photos) && photos.length > 0 ? photos : ['https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&auto=format&fit=crop&q=80'],
        phone,
        whatsApp: whatsApp || phone.replace(/\s+/g, ''),
        email,
        location: location || 'Cameroun',
        isVerified: true,
        createdAt: new Date().toISOString().split('T')[0],
        openPositions: []
      };

      miniSitesStore.unshift(newMiniSite);
      statsStore.partnerCompanies += 1;

      const waMsg = `Bonjour Mboko Jobs !\nJe souhaite valider la mise en ligne de mon mini-site entreprise :\n🏢 *Nom* : ${companyName}\n🌐 *Secteur* : ${domain}\n📍 *Ville* : ${location}\n📱 *Tel* : ${phone}\n\nURL générée : /entreprise/${slug}`;
      const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMsg)}`;

      res.status(201).json({
        success: true,
        message: 'Votre mini-site a été créé avec succès !',
        miniSite: newMiniSite,
        whatsAppUrl
      });
    } catch (error: any) {
      console.error('Error in POST /api/visibilite:', error);
      res.status(500).json({ success: false, message: 'Erreur lors de la création du mini-site.' });
    }
  });

  // 5. Events Endpoints
  app.get('/api/evenements', (req, res) => {
    res.json({ success: true, events: eventsStore });
  });

  app.post('/api/evenements/inscription', (req, res) => {
    const { eventId, fullName, email, phone, profileType } = req.body;
    if (!eventId || !fullName || !phone) {
      return res.status(400).json({ success: false, message: 'Nom et téléphone obligatoires pour l\'inscription.' });
    }

    const registration: EventRegistration = {
      id: `reg-${Date.now()}`,
      eventId,
      fullName,
      email: email || '',
      phone,
      profileType: profileType || 'Candidat'
    };

    eventRegistrationsStore.push(registration);

    // Update event counter
    const evt = eventsStore.find(e => e.id === eventId);
    if (evt) {
      evt.registeredCount += 1;
    }

    const waText = `Bonjour Mboko Jobs !\nJe confirme mon inscription à l'événement : *${evt ? evt.title : 'Événement Recrutement'}*\n\n👤 *Nom* : ${fullName}\n📱 *Tel* : ${phone}\n📧 *Email* : ${email}`;
    const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;

    res.json({
      success: true,
      message: 'Inscription enregistrée avec succès !',
      whatsAppUrl
    });
  });

  app.post('/api/evenements/proposer', (req, res) => {
    const { companyName, contactPerson, phoneWhatsApp, email, eventDate, eventType, targetProfiles, expectedParticipants, description } = req.body;

    const proposal: EventProposal = {
      id: `prop-${Date.now()}`,
      companyName,
      contactPerson,
      phoneWhatsApp,
      email,
      eventDate,
      eventType,
      targetProfiles,
      expectedParticipants: parseInt(expectedParticipants) || 20,
      description,
      createdAt: new Date().toISOString()
    };

    eventProposalsStore.push(proposal);

    const waMsg = `*PROPOSITION D'ÉVÉNEMENT RECRUTEMENT*\n🏢 *Entreprise* : ${companyName}\n👤 *Contact* : ${contactPerson}\n📱 *Tel* : ${phoneWhatsApp}\n📅 *Date souhaitée* : ${eventDate}\n👥 *Profils recherchés* : ${targetProfiles}`;
    const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMsg)}`;

    res.status(201).json({
      success: true,
      message: 'Votre proposition d\'événement a été reçue. Notre équipe vous recontactera sous 24h.',
      whatsAppUrl
    });
  });

  // 6. Services Endpoints
  app.get('/api/services', (req, res) => {
    res.json({ success: true, services: initialServices });
  });

  app.post('/api/services/commander', (req, res) => {
    const { serviceTitle, fullName, phone, email, details } = req.body;
    
    const waMessage = `*COMMANDE DE SERVICE MBOKO JOBS*\n\n📌 *Service* : ${serviceTitle}\n👤 *Nom* : ${fullName}\n📱 *Tel/WhatsApp* : ${phone}\n📧 *Email* : ${email || 'Non fourni'}\n📝 *Précisions* : ${details || 'Aucune'}`;
    const whatsAppUrl = `https://wa.me/${MBOKO_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;

    res.json({
      success: true,
      message: `Commande reçue pour le service "${serviceTitle}". Cliquez ci-dessous pour valider immédiatement avec un conseiller sur WhatsApp.`,
      whatsAppUrl
    });
  });

  // 7. Practical Advice / Articles
  app.get('/api/conseils', (req, res) => {
    res.json({ success: true, articles: initialArticles });
  });

  app.get('/api/conseils/:slug', (req, res) => {
    const article = initialArticles.find(a => a.slug === req.params.slug);
    if (!article) {
      return res.status(404).json({ success: false, message: 'Article non trouvé.' });
    }
    res.json({ success: true, article });
  });

  // 8. AI Career & CV Assistant (Powered by Gemini API)
  app.post('/api/ai/career-advice', async (req, res) => {
    try {
      const { userQuery, candidateProfile } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.json({
          success: true,
          advice: `💡 **Conseil Express Mboko Jobs** :\n\n- **1. CV concis & percutant** : Limitez votre CV à 1 page synthétique avec des réalisations chiffrées.\n- **2. Postulez en direct** : Utilisez le formulaire de la page **Admission** de Mboko Jobs pour être transmis directement aux recruteurs au Cameroun.\n- **3. Préparation d'entretien** : Entraînez-vous à présenter votre parcours en 90 secondes (Nom, diplôme, compétences clés et ce que vous apportez à l'entreprise).\n\n*Conseil : Activez la clé GEMINI_API_KEY pour débloquer l'analyse IA sur-mesure !*`
        });
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `Tu es l'expert RH et conseiller carrière senior de "Mboko Jobs", la plateforme référence pour l'emploi au Cameroun et en Afrique.
      L'utilisateur te demande : "${userQuery || 'Comment réussir mon recrutement au Cameroun ?'}"
      Profil candidat potentiel : ${candidateProfile || 'Jeune diplômé ou professionnel en recherche de postes'}.
      
      Fournis une réponse très motivante, professionnelle, claire et bien structurée en français (avec des puces et du gras). Inclut des conseils pratiques applicables immédiatement pour le marché de l'emploi au Cameroun et dans la sous-région CEMAC (ex: Yaoundé, Douala, Garoua, Bafoussam), et mentionne subtilement comment les services de Mboko Jobs (rédaction de CV, mini-sites entreprise, admission) peuvent l'aider.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      res.json({
        success: true,
        advice: response.text
      });
    } catch (error: any) {
      console.error('Error in Gemini AI endpoint:', error);
      res.json({
        success: true,
        advice: `💡 **Conseil Mboko Jobs** : Mettez en valeur vos compétences opérationnelles, gardez un CV structuré en PDF, et contactez-nous directement via l'onglet **Admission** ou sur WhatsApp (+1 289 630 1143) pour un accompagnement sur-mesure.`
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
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Mboko Jobs Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
