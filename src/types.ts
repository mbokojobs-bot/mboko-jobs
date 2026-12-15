export interface CandidateApplication {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  cityCountry: string;
  domain: string;
  educationLevel: string;
  experienceLevel: string;
  contractType: 'CDI' | 'CDD' | 'Stage' | 'Freelance' | 'Autre';
  cvFileName?: string;
  cvFileUrl?: string;
  coverLetterFileName?: string;
  coverLetterUrl?: string;
  message?: string;
  createdAt: string;
  status: 'Reçu' | 'En cours d\'évaluation' | 'Sélectionné' | 'Transmis aux entreprises';
}

export interface EmployerRequest {
  id: string;
  companyName: string;
  contactPerson: string;
  phoneWhatsApp: string;
  email: string;
  location: string;
  needType: 'Recrutement (CDI/CDD)' | 'Stagiaires' | 'Mission Freelance' | 'Prestation Ponctuelle';
  jobTitle: string;
  requiredSkills: string;
  yearsExperience: string;
  positionsCount: number;
  startDate: string;
  salaryBudget?: string;
  descriptionFileName?: string;
  createdAt: string;
  status: 'Reçue' | 'En qualification' | 'Diffusion en cours' | 'Clôturée';
}

export interface CompanyMiniSite {
  id: string;
  slug: string;
  companyName: string;
  domain: string;
  description: string;
  logoUrl: string;
  photos: string[];
  phone: string;
  whatsApp: string;
  email: string;
  location: string;
  isVerified: boolean;
  createdAt: string;
  openPositions?: {
    title: string;
    type: string;
    description: string;
  }[];
}

export interface RecruitmentEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  format: 'Présentiel' | 'En ligne' | 'Hybride';
  description: string;
  targetProfiles: string[];
  participatingCompanies: string[];
  imageUrl?: string;
  registeredCount: number;
  isUpcoming: boolean;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  fullName: string;
  email: string;
  phone: string;
  profileType: 'Candidat' | 'Entreprise';
}

export interface EventProposal {
  id: string;
  companyName: string;
  contactPerson: string;
  phoneWhatsApp: string;
  email: string;
  eventDate: string;
  eventType: string;
  targetProfiles: string;
  expectedParticipants: number;
  description: string;
  createdAt: string;
}

export interface JobService {
  id: string;
  title: string;
  category: 'Candidats' | 'Entreprises' | 'Rédaction' | 'Événements';
  shortDesc: string;
  fullDesc: string;
  benefits: string[];
  processSteps: string[];
  startingPrice: string;
  iconName: string;
  popular?: boolean;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  category: string;
  readTime: string;
  publishedAt: string;
  summary: string;
  content: string;
  imageUrl: string;
  youtubeUrl?: string;
  author: string;
}

export interface PlatformStats {
  cvsProcessed: number;
  partnerCompanies: number;
  eventsOrganized: number;
  successfulMatches: number;
}

export type UserRole = 'candidat' | 'entreprise' | 'superadmin';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export interface CompanyVerificationRecord {
  id: string;
  uid: string;
  companyName: string;
  email: string;
  phone: string;
  city: string;
  sector: string;
  rccmNumber?: string;
  docFilename: string;
  docOriginalName: string;
  docMimeType: string;
  docUrl: string;
  status: VerificationStatus;
  reviewNote?: string;
  submittedAt: string;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  type: 'Emploi' | 'Stage' | 'Concours' | 'Bourse';
  sector?: string;
  location: string;
  deadline: string;
  publishedAt: string;
  contractType?: string;
  salaryOrStipend?: string;
  degreeRequired?: string;
  description: string;
  requirements: string[];
  officialDocUrl?: string;
  whatsAppContact?: string;
  isHot?: boolean;
  ownerUid?: string;
  authorEmail?: string;
  status?: 'active' | 'paused';
  isVerifiedCompany?: boolean;
  createdAt?: string;
}

