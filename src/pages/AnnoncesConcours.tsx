import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, addDoc, query, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { PageHeroHeader } from '../components/PageHeroHeader';
import { safeFetchJson } from '../lib/api';
import { OpportunityItem } from '../types';
import {
  CAMEROON_CONTRACT_TYPES,
  CAMEROON_SECTORS,
  CAMEROON_CITIES,
} from '../data/searchConstants';
import {
  Briefcase,
  Award,
  MapPin,
  CheckCircle2,
  Building2,
  ArrowRight,
  MessageSquare,
  X,
  Clock,
  BadgeAlert,
  PlusCircle,
  Send,
  AlertCircle,
  FileText,
  GraduationCap,
  Landmark,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { JobSearchBar } from '../components/JobSearchBar';
import teamOfficeImg from '../assets/images/cameroon_office_team_1797261938820.jpg';

const mockOpportunities: OpportunityItem[] = [
  {
    id: 'opp-1',
    title: 'Ingénieur Réseaux & Sécurité Télécom',
    organization: 'Kumba Tech Solutions (PME Partenaire)',
    type: 'Emploi',
    sector: 'Informatique & Télécoms',
    location: 'Douala - Akwa',
    deadline: '15 Août',
    publishedAt: 'Il y a 2 jours',
    contractType: 'CDI',
    salaryOrStipend: '450 000 - 650 000 FCFA / mois',
    degreeRequired: 'Bac+4 / Bac+5 en Télécoms ou Informatique',
    description:
      "Kumba Tech Solutions recrute un Ingénieur Réseaux chevronné pour la gestion des infrastructures clientes et la sécurité des données d'entreprises.",
    requirements: [
      'Maîtrise de Cisco, Fortinet et réseaux IP/VLAN',
      "Au moins 3 ans d'expérience dans un environnement télécom",
      'Certifications CCNA/CCNP fortement appréciées',
    ],
    whatsAppContact: '237699001122',
    isHot: true,
  },
  {
    id: 'opp-2',
    title: 'Concours Direct MINFOPRA - Administrateurs Civils',
    organization: 'Ministère de la Fonction Publique & Réforme Admin',
    type: 'Concours',
    sector: 'Administration & Fonction Publique',
    location: 'Yaoundé, Douala, Garoua, Bafoussam',
    deadline: '30 Septembre',
    publishedAt: 'Il y a 1 jour',
    contractType: 'Fonction Publique',
    degreeRequired: 'Master 2 en Droit, Science Politique ou Économie',
    description:
      "Arrêté ministériel portant ouverture du concours direct pour le recrutement de 150 élèves Administrateurs Civils à l'ENAM.",
    requirements: [
      'Être de nationalité camerounaise et âgé de 32 ans au plus',
      'Dossier complet comprenant extrait de casier judiciaire et acte de naissance',
      'Reçu de versement des frais de concours',
    ],
    officialDocUrl: '#',
    isHot: true,
  },
  {
    id: 'opp-3',
    title: 'Stage Professionnel - Assistant Marketing & Community Manager',
    organization: 'Simbock Agro & Services',
    type: 'Stage',
    sector: 'Commerce, Vente & Marketing',
    location: 'Yaoundé - Bastos',
    deadline: '20 Août',
    publishedAt: 'Il y a 3 jours',
    contractType: 'Stage (6 mois - Pré-embauche CDI)',
    salaryOrStipend: 'Gratification mensuelle 100 000 FCFA',
    degreeRequired: 'Bac+2 / Bac+3 en Marketing, Communication ou Vente',
    description:
      'Nous recherchons un jeune talent dynamique pour animer la présence digitale, gérer les campagnes WhatsApp et assister la direction commerciale.',
    requirements: [
      'Excellente maîtrise de Canva, Meta Business & WhatsApp Business',
      'Aisance rédactionnelle irréprochable en français',
      'Esprit créatif et autonomie',
    ],
    whatsAppContact: '237699001122',
  },
  {
    id: 'opp-4',
    title: "Bourse d'Étude d'Excellence BAD - Master Professionnel",
    organization: 'Banque Africaine de Développement (BAD)',
    type: 'Bourse',
    sector: 'Énergie & Mines',
    location: 'En ligne / Télétravail',
    deadline: '10 Octobre',
    publishedAt: 'Il y a 5 jours',
    contractType: 'Bourse',
    salaryOrStipend: 'Prise en charge à 100% (Scolarité + Allocation)',
    degreeRequired: 'Licence ou Bachelor avec Mention',
    description:
      'Programme de bourses pour masters professionnels dans les énergies renouvelables, agronomie et finance inclusive pour jeunes professionnels africains.',
    requirements: [
      "Avoir au moins 2 ans d'expérience professionnelle",
      "Être ressortissant d'un pays membre de la BAD (Cameroun inclus)",
      "Lettre de motivation solide et projet professionnel d'impact",
    ],
    officialDocUrl: '#',
  },
  {
    id: 'opp-5',
    title: 'Comptable Général & Gestionnaire de Paie',
    organization: 'Cabinet RH & Audit Partenaire',
    type: 'Emploi',
    sector: 'Finance, Banque & Comptabilité',
    location: 'Garoua, Cameroun',
    deadline: '28 Août',
    publishedAt: 'Il y a 4 jours',
    contractType: 'CDI',
    salaryOrStipend: '300 000 - 400 000 FCFA / mois',
    degreeRequired: 'Bac+3 / BTS en Comptabilité & Gestion (CG)',
    description:
      'Tenue de la comptabilité générale, déclarations fiscales (DSF, TVA) et gestion des fiches de paie pour un portefeuille de PME dans le Nord Cameroun.',
    requirements: [
      'Maîtrise du logiciel SAGE Comptabilité 100c',
      'Connaissance approfondie du système comptable OHADA révisé',
      'Rigueur et discrétion professionnelle',
    ],
    whatsAppContact: '237699001122',
  },
  {
    id: 'opp-6',
    title: "Concours d'Entrée à l'École Polytechnique de Yaoundé (ENSPY)",
    organization: 'Université de Yaoundé I - ENSPY',
    type: 'Concours',
    sector: 'Administration & Fonction Publique',
    location: 'Yaoundé, Douala, Bafoussam, Garoua',
    deadline: '15 Septembre',
    publishedAt: 'Il y a 6 jours',
    contractType: 'Fonction Publique',
    degreeRequired: 'Baccalauréat C, D, E, F, TI ou GCE A Level',
    description:
      "Concours d'entrée en 1ère année du cycle d'Ingénieur de Conception à l'École Nationale Supérieure Polytechnique de Yaoundé.",
    requirements: [
      'Titulaire du Baccalauréat scientifique ou équivalent',
      'Épreuves écrites : Mathématiques, Physique et Culture Générale',
      'Frais de concours payables dans les agences partenaires',
    ],
    officialDocUrl: '#',
  },
  {
    id: 'opp-7',
    title: 'Conducteur de Travaux Génie Civil & Infrastructures',
    organization: 'BTP Wouri Constructions SARL',
    type: 'Emploi',
    sector: 'BTP, Transport & Logistique',
    location: 'Kribi, Cameroun',
    deadline: '25 Août',
    publishedAt: 'Il y a 2 jours',
    contractType: 'CDD (18 mois renouvelable)',
    salaryOrStipend: '380 000 - 520 000 FCFA / mois',
    degreeRequired: 'BTS / Licence Professionnelle en Génie Civil',
    description:
      'Supervision technique des chantiers de voirie et génie civil sur le corridor portuaire de Kribi, suivi des équipes et contrôle qualité matériaux.',
    requirements: [
      "Minimum 2 ans d'expérience sur chantier BTP au Cameroun",
      'Maîtrise AutoCAD et métrés de chantier',
      'Disponibilité immédiate à Kribi',
    ],
    whatsAppContact: '237699001122',
    isHot: true,
  },
  {
    id: 'opp-8',
    title: 'Technicien Qualité & Production Agroalimentaire',
    organization: 'Bami Agro Business',
    type: 'Emploi',
    sector: 'Agroalimentaire & Industrie',
    location: 'Bafoussam, Cameroun',
    deadline: '05 Septembre',
    publishedAt: 'Il y a 3 jours',
    contractType: 'CDI',
    salaryOrStipend: '220 000 - 300 000 FCFA / mois',
    degreeRequired: 'DUT / Licence en Industries Agroalimentaires ou Bio',
    description:
      "Contrôle qualité des matières premières et respect des normes d'hygiène sur les lignes de transformation et de conditionnement de jus naturels.",
    requirements: [
      'Connaissance des normes HACCP et traçabilité alimentaire',
      'Expérience en unité de production agro-industrielle',
      'Résidence souhaitée à Bafoussam ou environs',
    ],
    whatsAppContact: '237699001122',
  },
  {
    id: 'opp-9',
    title: 'Infirmier Diplômé d’État & Coordinateur Soins',
    organization: 'Polyclinique Santé Espoir',
    type: 'Emploi',
    sector: 'Santé & Éducation',
    location: 'Douala - Bonapriso',
    deadline: '12 Septembre',
    publishedAt: 'Il y a 1 jour',
    contractType: 'CDD',
    salaryOrStipend: '200 000 - 280 000 FCFA / mois',
    degreeRequired: 'Diplôme d’État d’Infirmier (IDE)',
    description:
      'Prise en charge des soins infirmiers, coordination des gardes et accompagnement des patients au sein d’un établissement médical moderne à Douala.',
    requirements: [
      'Inscription valide à l’ordre professionnel',
      'Expérience de 2 ans minimum en service hospitalier',
      'Sens de l’écoute et rigueur clinique',
    ],
    whatsAppContact: '237699001122',
  },
  {
    id: 'opp-10',
    title: 'Consultant Développeur Web & Intégration Mobile Money',
    organization: 'Fintech Cameroun Hub',
    type: 'Emploi',
    sector: 'Informatique & Télécoms',
    location: 'En ligne / Télétravail (Buea / Douala)',
    deadline: '22 Septembre',
    publishedAt: 'Il y a 2 jours',
    contractType: 'Freelance',
    salaryOrStipend: '500 000 - 800 000 FCFA / mission',
    degreeRequired: 'Bac+3 en Informatique ou expérience équivalente',
    description:
      'Intégration des passerelles de paiement MTN MoMo et Orange Money sur des portails marchands React/Node.js avec suivi de facturation.',
    requirements: [
      'Maîtrise TypeScript, React, Node.js et API REST sécurisées',
      'Références vérifiables de projets e-commerce ou SaaS',
      'Autonomie et respect strict des délais',
    ],
    whatsAppContact: '237699001122',
  },
];

function inferSector(opp: { sector?: string; type: string; title: string; description: string }): string {
  if (opp.sector) return opp.sector;
  const haystack = `${opp.title} ${opp.description}`.toLowerCase();
  if (haystack.includes('télécom') || haystack.includes('développ') || haystack.includes('informatique') || haystack.includes('réseau')) {
    return 'Informatique & Télécoms';
  }
  if (opp.type === 'Concours' || haystack.includes('minfopra') || haystack.includes('enam') || haystack.includes('administration')) {
    return 'Administration & Fonction Publique';
  }
  if (haystack.includes('comptab') || haystack.includes('finance') || haystack.includes('banque') || haystack.includes('paie')) {
    return 'Finance, Banque & Comptabilité';
  }
  if (haystack.includes('agro') || haystack.includes('industrie') || haystack.includes('usine')) {
    return 'Agroalimentaire & Industrie';
  }
  if (haystack.includes('marketing') || haystack.includes('commercial') || haystack.includes('vente')) {
    return 'Commerce, Vente & Marketing';
  }
  if (haystack.includes('btp') || haystack.includes('logistique') || haystack.includes('transport') || haystack.includes('chauffeur')) {
    return 'BTP, Transport & Logistique';
  }
  if (haystack.includes('santé') || haystack.includes('infirmier') || haystack.includes('médecin') || haystack.includes('éducation')) {
    return 'Santé & Éducation';
  }
  if (haystack.includes('énergie') || haystack.includes('mine') || haystack.includes('solaire')) {
    return 'Énergie & Mines';
  }
  return 'Commerce, Vente & Marketing';
}

interface AnnoncesConcoursProps {
  setActiveTab: (tab: string) => void;
  initialSearchQuery?: string;
  initialLocationQuery?: string;
  initialContractType?: string;
  initialSector?: string;
}

export const AnnoncesConcours: React.FC<AnnoncesConcoursProps> = ({
  setActiveTab,
  initialSearchQuery = '',
  initialLocationQuery = '',
  initialContractType = 'Tous',
  initialSector = '',
}) => {
  const { currentUser, openAuth, getIdToken } = useAuth();
  const [roleGateMessage, setRoleGateMessage] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<'Tous' | 'Emploi' | 'Stage' | 'Concours' | 'Bourse'>('Tous');
  const [searchKeyword, setSearchKeyword] = useState(initialSearchQuery);
  const [searchLocation, setSearchLocation] = useState(initialLocationQuery);
  const [contractFilter, setContractFilter] = useState(initialContractType || 'Tous');
  const [sectorFilter, setSectorFilter] = useState(initialSector);
  const [sortOrder, setSortOrder] = useState<'recent' | 'oldest' | 'deadline'>('recent');
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(null);
  const [firestoreOpps, setFirestoreOpps] = useState<OpportunityItem[]>([]);
  const [backendOpps, setBackendOpps] = useState<OpportunityItem[]>([]);

  useEffect(() => {
    setSearchKeyword(initialSearchQuery);
  }, [initialSearchQuery]);

  useEffect(() => {
    setSearchLocation(initialLocationQuery);
  }, [initialLocationQuery]);

  useEffect(() => {
    setContractFilter(initialContractType || 'Tous');
  }, [initialContractType]);

  useEffect(() => {
    setSectorFilter(initialSector);
  }, [initialSector]);

  // Publish Opportunity Modal State
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [newOpp, setNewOpp] = useState({
    title: '',
    organization: currentUser?.name || '',
    type: 'Emploi' as 'Emploi' | 'Stage' | 'Concours' | 'Bourse',
    sector: CAMEROON_SECTORS[0] as string,
    location: 'Douala',
    deadline: '',
    contractType: 'CDI',
    salaryOrStipend: '',
    degreeRequired: 'Licence / Master',
    description: '',
    requirements: '',
    whatsAppContact: '237699001122',
  });

  const loadBackendOpportunities = () => {
    safeFetchJson('/api/opportunities').then((data) => {
      if (data?.success && Array.isArray(data.opportunities)) {
        setBackendOpps(data.opportunities);
      }
    });
  };

  const handlePublishOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOpp.title || !newOpp.organization || !newOpp.description) {
      return;
    }
    setIsPublishing(true);
    setPublishError(null);
    try {
      const idToken = await getIdToken();
      if (!idToken) {
        setPublishError('Veuillez vous reconnecter avec votre compte Entreprise validé.');
        setIsPublishing(false);
        return;
      }

      const oppData = {
        ownerUid: currentUser?.id || '',
        title: newOpp.title,
        organization: newOpp.organization,
        type: newOpp.type,
        sector: newOpp.sector,
        location: newOpp.location || 'Cameroun',
        deadline: newOpp.deadline || 'Ouvert',
        publishedAt: "Aujourd'hui",
        contractType: newOpp.contractType,
        salaryOrStipend: newOpp.salaryOrStipend || 'Selon profil',
        degreeRequired: newOpp.degreeRequired || 'Non spécifié',
        description: newOpp.description,
        requirements: newOpp.requirements
          ? newOpp.requirements
              .split('\n')
              .map((r) => r.trim())
              .filter(Boolean)
          : ['Dossier de candidature complet', 'Disponibilité immédiate'],
        whatsAppContact: newOpp.whatsAppContact || '237699001122',
        status: 'active' as const,
        isHot: true,
        createdAt: new Date().toISOString(),
        authorEmail: currentUser?.email || 'recruteur@mbokojobs.com',
      };

      const res = await fetch('/api/opportunities', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(oppData),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setPublishError(data?.message || "Erreur serveur lors de la publication de l'opportunité.");
        return;
      }

      try {
        await addDoc(collection(db, 'opportunities'), oppData);
      } catch (fsErr) {
        console.warn('Firestore opportunities sync warning:', fsErr);
      }

      loadBackendOpportunities();
      setPublishSuccess(true);
      setTimeout(() => {
        setPublishSuccess(false);
        setIsPublishModalOpen(false);
        setNewOpp({
          title: '',
          organization: currentUser?.name || '',
          type: 'Emploi',
          sector: CAMEROON_SECTORS[0],
          location: 'Douala',
          deadline: '',
          contractType: 'CDI',
          salaryOrStipend: '',
          degreeRequired: 'Licence / Master',
          description: '',
          requirements: '',
          whatsAppContact: '237699001122',
        });
      }, 1500);
    } catch (err) {
      console.error(err);
      setPublishError('Erreur réseau lors de la publication. Veuillez réessayer.');
    } finally {
      setIsPublishing(false);
    }
  };

  useEffect(() => {
    loadBackendOpportunities();

    const opportunitiesQuery = query(collection(db, 'opportunities'), limit(50));
    const unsubscribe = onSnapshot(
      opportunitiesQuery,
      (snapshot) => {
        const liveList: OpportunityItem[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          liveList.push({
            id: docSnap.id,
            title: data.title || 'Opportunité Sans Titre',
            organization: data.organization || 'Entreprise Partenaire',
            type: (data.type as OpportunityItem['type']) || 'Emploi',
            sector: data.sector || undefined,
            location: data.location || 'Cameroun',
            deadline: data.deadline || 'Ouvert',
            publishedAt: 'Récemment',
            contractType: data.contractType || 'CDI',
            salaryOrStipend: data.salaryOrStipend || 'Selon profil',
            degreeRequired: data.degreeRequired || 'Bac / Licence / Master',
            description: data.description || "Description de l'opportunité.",
            requirements: Array.isArray(data.requirements)
              ? data.requirements
              : ['Expérience exigée', 'Dossier complet'],
            whatsAppContact: data.whatsAppContact || '237699001122',
            isHot: true,
          });
        });
        setFirestoreOpps(liveList);
      },
      (err) => {
        console.warn('Erreur synchronisation Firestore opportunities:', err);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleSearch = (kw: string, loc: string, ct: string, sec: string) => {
    setSearchKeyword(kw);
    setSearchLocation(loc);
    setContractFilter(ct || 'Tous');
    setSectorFilter(sec);
  };

  const resetAllFilters = () => {
    setSearchKeyword('');
    setSearchLocation('');
    setContractFilter('Tous');
    setSectorFilter('');
    setSelectedType('Tous');
  };

  const allOpportunities = useMemo(() => {
    const merged: OpportunityItem[] = [];
    const seenKeys = new Set<string>();
    for (const item of [...backendOpps, ...firestoreOpps, ...mockOpportunities]) {
      const key = `${item.title.toLowerCase()}::${item.organization.toLowerCase()}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        merged.push({
          ...item,
          sector: inferSector(item),
        });
      }
    }
    return merged;
  }, [backendOpps, firestoreOpps]);

  const filteredOpportunities = useMemo(() => {
    const result = allOpportunities.filter((opp) => {
      if (selectedType !== 'Tous' && opp.type !== selectedType) return false;

      if (contractFilter !== 'Tous') {
        const ct = (opp.contractType || '').toLowerCase();
        if (contractFilter === 'CDI' && !ct.includes('cdi')) return false;
        if (contractFilter === 'CDD' && !ct.includes('cdd')) return false;
        if (contractFilter === 'Stage' && opp.type !== 'Stage' && !ct.includes('stage')) return false;
        if (
          contractFilter === 'Fonction Publique' &&
          opp.type !== 'Concours' &&
          !ct.includes('fonction publique')
        ) {
          return false;
        }
        if (contractFilter === 'Freelance' && !ct.includes('freelance')) return false;
        if (contractFilter === 'Bourse' && opp.type !== 'Bourse' && !ct.includes('bourse')) return false;
      }

      if (sectorFilter && opp.sector !== sectorFilter) {
        return false;
      }

      if (searchKeyword.trim() !== '') {
        const q = searchKeyword.toLowerCase();
        const matchesTitle = opp.title.toLowerCase().includes(q);
        const matchesOrg = opp.organization.toLowerCase().includes(q);
        const matchesDesc = opp.description.toLowerCase().includes(q);
        const matchesSector = (opp.sector || '').toLowerCase().includes(q);
        const matchesContract = (opp.contractType || '').toLowerCase().includes(q);
        const matchesReq = opp.requirements.some((r) => r.toLowerCase().includes(q));
        if (!matchesTitle && !matchesOrg && !matchesDesc && !matchesSector && !matchesContract && !matchesReq) {
          return false;
        }
      }

      if (searchLocation.trim() !== '') {
        const locQuery = searchLocation.toLowerCase();
        if (!opp.location.toLowerCase().includes(locQuery)) return false;
      }

      return true;
    });

    if (sortOrder === 'recent') {
      result.sort((a, b) => b.id.localeCompare(a.id));
    } else if (sortOrder === 'oldest') {
      result.sort((a, b) => a.id.localeCompare(b.id));
    } else if (sortOrder === 'deadline') {
      result.sort((a, b) => a.deadline.localeCompare(b.deadline));
    }

    return result;
  }, [allOpportunities, selectedType, searchKeyword, searchLocation, contractFilter, sectorFilter, sortOrder]);

  const hasActiveFilters = Boolean(
    searchKeyword.trim() ||
      searchLocation ||
      contractFilter !== 'Tous' ||
      sectorFilter ||
      selectedType !== 'Tous'
  );

  const renderTypeIcon = (type: OpportunityItem['type']) => {
    switch (type) {
      case 'Emploi':
        return <Briefcase className="w-3.5 h-3.5" />;
      case 'Stage':
        return <GraduationCap className="w-3.5 h-3.5" />;
      case 'Concours':
        return <Landmark className="w-3.5 h-3.5" />;
      case 'Bourse':
        return <Award className="w-3.5 h-3.5" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="pb-12"
    >
      <PageHeroHeader
        badge="Portail Opportunités & Emplois Cameroun"
        title="Annonces d'Emploi,"
        highlightText="Stages & Concours MINFOPRA"
        description="Retrouvez toutes les offres vérifiées des PME camerounaises et les arrêtés officiels des concours administratifs. Filtrez précisément par type de contrat et secteur d'activité."
        image={teamOfficeImg}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 pt-6">
        {/* ENHANCED JOB SEARCH ENGINE */}
        <JobSearchBar
          initialKeyword={searchKeyword}
          initialLocation={searchLocation}
          initialContractType={contractFilter}
          initialSector={sectorFilter}
          onSearch={handleSearch}
        />

        {/* CATEGORY TABS + SEGMENTED CONTRACT BAR + SECTOR & CITY FILTERS */}
        <div className="space-y-4 border-b border-slate-200 pb-5">
          {/* Category Tabs */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {(['Tous', 'Emploi', 'Stage', 'Concours', 'Bourse'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    selectedType === type
                      ? 'bg-emerald-600 text-white neon-emerald-btn'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  {type !== 'Tous' && renderTypeIcon(type)}
                  <span>
                    {type === 'Tous' && 'Toutes les opportunités'}
                    {type === 'Emploi' && "Offres d'Emploi"}
                    {type === 'Stage' && 'Stages'}
                    {type === 'Concours' && 'Concours Publics'}
                    {type === 'Bourse' && 'Bourses'}
                  </span>
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setRoleGateMessage(null);
                if (!currentUser) {
                  openAuth();
                  return;
                }
                if (currentUser.role === 'entreprise' && currentUser.verificationStatus !== 'approved') {
                  setActiveTab('dashboard-entreprise');
                  return;
                }
                if (currentUser.role === 'candidat') {
                  setRoleGateMessage(
                    "La publication d'offres est réservée aux entreprises validées. Créez un compte Entreprise avec votre justificatif légal pour publier."
                  );
                  return;
                }
                setIsPublishModalOpen(true);
              }}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs neon-emerald-btn flex items-center gap-1.5 cursor-pointer transition active:scale-95 shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Publier une Offre</span>
            </button>
          </div>

          {roleGateMessage && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs font-medium text-amber-900 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>{roleGateMessage}</span>
              </div>
              <button
                onClick={() => setRoleGateMessage(null)}
                className="text-amber-800 hover:text-amber-950 font-bold cursor-pointer"
              >
                Fermer
              </button>
            </div>
          )}

          {/* Segmented Contract Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
              Type de contrat :
            </span>
            {(['Tous', ...CAMEROON_CONTRACT_TYPES] as const).map((ct) => {
              const isSelected = contractFilter === ct;
              return (
                <button
                  key={ct}
                  type="button"
                  onClick={() => setContractFilter(ct)}
                  className={`relative px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    isSelected
                      ? 'text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="contract-pill-active"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 bg-emerald-600 rounded-xl shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{ct}</span>
                </button>
              );
            })}
          </div>

          {/* Advanced Dropdown Filters (Sector, City, Sort) + Count */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-700">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Sector Filter */}
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-xs">
                <Building2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="text-slate-400 font-normal">Secteur:</span>
                <select
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value)}
                  className="bg-transparent text-slate-900 font-extrabold outline-none cursor-pointer max-w-[210px]"
                >
                  <option value="">Tous les secteurs</option>
                  {CAMEROON_SECTORS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>

              {/* City Filter */}
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-xs">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="text-slate-400 font-normal">Ville:</span>
                <select
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                  className="bg-transparent text-slate-900 font-extrabold outline-none cursor-pointer"
                >
                  <option value="">Tout le Cameroun</option>
                  {CAMEROON_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort Order */}
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-xs">
                <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="text-slate-400 font-normal">Tri:</span>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as 'recent' | 'oldest' | 'deadline')}
                  className="bg-transparent text-emerald-800 font-extrabold outline-none cursor-pointer"
                >
                  <option value="recent">Plus récents d'abord</option>
                  <option value="oldest">Plus anciens d'abord</option>
                  <option value="deadline">Date limite proche</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Réinitialiser</span>
                </button>
              )}
              <div className="text-xs text-slate-600 font-extrabold bg-white px-3.5 py-1.5 rounded-xl border border-slate-200 shrink-0 tabular-nums">
                <span className="text-emerald-700">{filteredOpportunities.length}</span> opportunité(s)
              </div>
            </div>
          </div>
        </div>

        {/* OPPORTUNITIES GRID */}
        {filteredOpportunities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOpportunities.map((opp, idx) => (
              <motion.div
                key={opp.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.24), ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -4 }}
                className="bg-white/95 backdrop-blur-xl border border-emerald-500/20 neon-emerald-ring rounded-3xl p-6 flex flex-col justify-between space-y-5 transition-all duration-300"
              >
                <div className="space-y-3">
                  {/* Header Row */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-full text-[10px] font-bold border bg-emerald-50 text-emerald-800 border-emerald-200 inline-flex items-center gap-1.5">
                      {renderTypeIcon(opp.type)}
                      <span>{opp.contractType || opp.type}</span>
                    </span>

                    {opp.isHot && (
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-emerald-800 font-bold text-[10px] flex items-center gap-1 border border-emerald-200">
                        <BadgeAlert className="w-3 h-3 text-emerald-600" /> PRIORITAIRE
                      </span>
                    )}
                  </div>

                  {/* Sector Tag */}
                  {opp.sector && (
                    <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="truncate">{opp.sector}</span>
                    </div>
                  )}

                  {/* Title & Organization */}
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 leading-snug line-clamp-2">
                      {opp.title}
                    </h3>
                    <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5 mt-1">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{opp.organization}</span>
                    </p>
                  </div>

                  <p className="text-xs text-slate-600 font-normal line-clamp-3 leading-relaxed">
                    {opp.description}
                  </p>

                  {/* Meta details */}
                  <div className="space-y-1.5 pt-2 text-[11px] text-slate-600 font-medium border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{opp.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>
                        Limite dépôt : <strong className="text-slate-900">{opp.deadline}</strong>
                      </span>
                    </div>
                    {opp.salaryOrStipend && (
                      <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>{opp.salaryOrStipend}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <button
                    onClick={() => setSelectedOpportunity(opp)}
                    className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs neon-emerald-btn transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Voir Détails & Postuler</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="bg-white/90 border border-slate-200 rounded-3xl p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <Briefcase className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              Aucune opportunité ne correspond à votre recherche
            </h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Essayez d'élargir vos filtres (type de contrat, secteur ou ville) pour consulter toutes les annonces disponibles au Cameroun.
            </p>
            <button
              onClick={resetAllFilters}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer transition"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}

        {/* OPPORTUNITY DETAIL MODAL */}
        <AnimatePresence>
          {selectedOpportunity && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white border border-emerald-500/30 rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8"
              >
                <button
                  onClick={() => setSelectedOpportunity(null)}
                  className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-700 transition cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="space-y-3 pr-8">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-block">
                      {selectedOpportunity.type} • {selectedOpportunity.contractType || 'Contrat Local'}
                    </span>
                    {selectedOpportunity.sector && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {selectedOpportunity.sector}
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl font-black text-slate-900">{selectedOpportunity.title}</h2>
                  <p className="text-sm font-extrabold text-emerald-700 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4" />
                    <span>{selectedOpportunity.organization}</span>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-medium text-slate-700">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-mono">
                      Lieu de travail / Examen
                    </span>
                    <strong className="text-slate-900 font-bold">{selectedOpportunity.location}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-mono">
                      Date limite de candidature
                    </span>
                    <strong className="text-emerald-700 font-extrabold">{selectedOpportunity.deadline}</strong>
                  </div>
                  {selectedOpportunity.degreeRequired && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono">
                        Niveau de diplôme requis
                      </span>
                      <strong className="text-slate-900 font-bold">{selectedOpportunity.degreeRequired}</strong>
                    </div>
                  )}
                  {selectedOpportunity.salaryOrStipend && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono">
                        Rémunération / Avantages
                      </span>
                      <strong className="text-emerald-700 font-extrabold">
                        {selectedOpportunity.salaryOrStipend}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-emerald-600" /> Description du Poste / Avis
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    {selectedOpportunity.description}
                  </p>
                </div>

                {selectedOpportunity.requirements && selectedOpportunity.requirements.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Exigences & Prérequis
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-700 font-medium">
                      {selectedOpportunity.requirements.map((req, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0"></span>
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <button
                    onClick={() => {
                      setSelectedOpportunity(null);
                      setActiveTab('admission');
                    }}
                    className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs neon-emerald-btn transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Briefcase className="w-4 h-4" />
                    <span>Déposer mon CV pour ce poste</span>
                  </button>

                  {selectedOpportunity.whatsAppContact && (
                    <a
                      href={`https://wa.me/${selectedOpportunity.whatsAppContact}?text=${encodeURIComponent(
                        `Bonjour, je souhaite postuler pour l'offre: ${selectedOpportunity.title}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto px-5 py-3 bg-slate-100 hover:bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Postuler via WhatsApp Direct</span>
                    </a>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* PUBLISH NEW OPPORTUNITY MODAL */}
        <AnimatePresence>
          {isPublishModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto"
              >
                <button
                  onClick={() => setIsPublishModalOpen(false)}
                  className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="space-y-1">
                  <span className="px-3 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-block">
                    Recrutement & Publication Officielle
                  </span>
                  <h2 className="text-2xl font-black text-slate-900">
                    Publier une Opportunité d'Emploi ou Concours
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Votre annonce sera enregistrée en direct dans la base de données Mboko Jobs et consultable immédiatement.
                  </p>
                </div>

                {publishSuccess ? (
                  <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-2">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                    <h3 className="text-base font-extrabold text-emerald-900">
                      Annonce publiée avec succès !
                    </h3>
                    <p className="text-xs text-emerald-700">
                      L'opportunité est désormais en ligne dans le flux des candidats.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handlePublishOpportunity} className="space-y-4">
                    {publishError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                        <span>{publishError}</span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-xs font-bold text-slate-700">
                          Titre de l'Opportunité / Poste *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="ex: Comptable Général OHADA / Chef de Projet BTP"
                          value={newOpp.title}
                          onChange={(e) => setNewOpp({ ...newOpp, title: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">
                          Entreprise ou Organisme *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="ex: Société Générale Cameroun"
                          value={newOpp.organization}
                          onChange={(e) => setNewOpp({ ...newOpp, organization: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Type d'Opportunité</label>
                        <select
                          value={newOpp.type}
                          onChange={(e) =>
                            setNewOpp({ ...newOpp, type: e.target.value as OpportunityItem['type'] })
                          }
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium cursor-pointer"
                        >
                          <option value="Emploi">Emploi CDI / CDD</option>
                          <option value="Stage">Stage Académique / Professionnel</option>
                          <option value="Concours">Concours Administratif / Grande École</option>
                          <option value="Bourse">Bourse d'Études</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">
                          Secteur d'Activité (Cameroun)
                        </label>
                        <select
                          value={newOpp.sector}
                          onChange={(e) => setNewOpp({ ...newOpp, sector: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium cursor-pointer"
                        >
                          {CAMEROON_SECTORS.map((sec) => (
                            <option key={sec} value={sec}>
                              {sec}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Type de Contrat</label>
                        <select
                          value={newOpp.contractType}
                          onChange={(e) => setNewOpp({ ...newOpp, contractType: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium cursor-pointer"
                        >
                          {CAMEROON_CONTRACT_TYPES.map((ct) => (
                            <option key={ct} value={ct}>
                              {ct}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">
                          Ville / Région au Cameroun
                        </label>
                        <input
                          type="text"
                          placeholder="ex: Douala - Akwa ou Yaoundé"
                          value={newOpp.location}
                          onChange={(e) => setNewOpp({ ...newOpp, location: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">
                          Date Limite de Candidature
                        </label>
                        <input
                          type="text"
                          placeholder="ex: 30 Septembre"
                          value={newOpp.deadline}
                          onChange={(e) => setNewOpp({ ...newOpp, deadline: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">
                          Rémunération / Salaire estimé
                        </label>
                        <input
                          type="text"
                          placeholder="ex: 350 000 - 500 000 FCFA"
                          value={newOpp.salaryOrStipend}
                          onChange={(e) => setNewOpp({ ...newOpp, salaryOrStipend: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">
                          Diplôme ou Niveau Requis
                        </label>
                        <input
                          type="text"
                          placeholder="ex: Bac+3 / Licence / Master / BTS"
                          value={newOpp.degreeRequired}
                          onChange={(e) => setNewOpp({ ...newOpp, degreeRequired: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-xs font-bold text-slate-700">
                          Numéro WhatsApp Recrutement
                        </label>
                        <input
                          type="text"
                          placeholder="ex: 237699001122"
                          value={newOpp.whatsAppContact}
                          onChange={(e) => setNewOpp({ ...newOpp, whatsAppContact: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Description Complète du Poste *
                      </label>
                      <textarea
                        required
                        rows={3}
                        placeholder="Décrivez les missions principales, les responsabilités et le contexte du recrutement..."
                        value={newOpp.description}
                        onChange={(e) => setNewOpp({ ...newOpp, description: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium resize-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Exigences & Compétences (une par ligne)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Maîtrise de la suite bureautique&#10;Expérience minimale de 2 ans&#10;Excellente élocution"
                        value={newOpp.requirements}
                        onChange={(e) => setNewOpp({ ...newOpp, requirements: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-medium resize-none"
                      />
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setIsPublishModalOpen(false)}
                        className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        disabled={isPublishing}
                        className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs neon-emerald-btn transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        <span>{isPublishing ? 'Enregistrement en direct...' : 'Enregistrer et Publier'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
