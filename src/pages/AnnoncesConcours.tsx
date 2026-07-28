import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import { 
  Briefcase, 
  GraduationCap, 
  Award, 
  MapPin, 
  Calendar, 
  CheckCircle2, 
  Building2, 
  ArrowRight, 
  Share2, 
  Download, 
  MessageSquare, 
  X, 
  Clock, 
  FileText,
  BadgeAlert,
  Sparkles
} from 'lucide-react';
import { JobSearchBar } from '../components/JobSearchBar';

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  type: 'Emploi' | 'Stage' | 'Concours' | 'Bourse';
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
}

const mockOpportunities: OpportunityItem[] = [
  {
    id: 'opp-1',
    title: 'Ingénieur Réseaux & Sécurité Télécom',
    organization: 'Kumba Tech Solutions (PME Partenaire)',
    type: 'Emploi',
    location: 'Douala - Akwa',
    deadline: '15 Août 2026',
    publishedAt: 'Il y a 2 jours',
    contractType: 'CDI',
    salaryOrStipend: '450 000 - 650 000 FCFA / mois',
    degreeRequired: 'Bac+4 / Bac+5 en Télécoms ou Informatique',
    description: 'Kumba Tech Solutions recrute un Ingénieur Réseaux chevronné pour la gestion des infrastructures clientes et la sécurité des données d\'entreprises.',
    requirements: [
      'Maîtrise de Cisco, Fortinet et réseaux IP/VLAN',
      'Au moins 3 ans d\'expérience dans un environnement télécom',
      'Certifications CCNA/CCNP fortement appréciées'
    ],
    whatsAppContact: '237699001122',
    isHot: true
  },
  {
    id: 'opp-2',
    title: 'Concours Direct MINFOPRA 2026 - Administrateurs Civils',
    organization: 'Ministère de la Fonction Publique & Réforme Admin',
    type: 'Concours',
    location: 'Centre d\'Examen : Yaoundé, Douala, Garoua, Bafoussam',
    deadline: '30 Septembre 2026',
    publishedAt: 'Il y a 1 jour',
    contractType: 'Fonction Publique Cameroun',
    degreeRequired: 'Master 2 en Droit, Science Politique ou Économie',
    description: 'Arrêté ministériel portant ouverture du concours direct pour le recrutement de 150 élèves Administrateurs Civils à l\'ENAM (École Nationale d\'Administration et de Magistrature).',
    requirements: [
      'Être de nationalité camerounaise et âgé de 32 ans au plus',
      'Dossier complet comprenant extrait de casier judiciaire et acte de naissance',
      'Reçu de versement des frais de concours'
    ],
    officialDocUrl: '#',
    isHot: true
  },
  {
    id: 'opp-3',
    title: 'Stage Professionnel - Assistant Marketing & Community Manager',
    organization: 'Simbock Agro & Services',
    type: 'Stage',
    location: 'Yaoundé - Bastos',
    deadline: '20 Août 2026',
    publishedAt: 'Il y a 3 jours',
    contractType: 'Stage Pro (6 mois - Récupérable en CDI)',
    salaryOrStipend: 'Gratification mensuelle 100 000 FCFA',
    degreeRequired: 'Bac+2 / Bac+3 en Marketing, Communication ou Vente',
    description: 'Nous recherchons un jeune talent dynamique pour animer la présence digitale, gérer les campagnes WhatsApp et assister la direction commerciale.',
    requirements: [
      'Excellente maîtrise de Canva, Facebook Business & WhatsApp Business',
      'Aisance rédactionnelle irreprochable en français',
      'Esprit créatif et autonomie'
    ],
    whatsAppContact: '237699001122'
  },
  {
    id: 'opp-4',
    title: 'Bourse d\'Étude d\'Excellence BAFD 2026-2027',
    organization: 'Banque Africaine de Développement (BAD)',
    type: 'Bourse',
    location: 'International / Master en Ligne ou Présentiel',
    deadline: '10 Octobre 2026',
    publishedAt: 'Il y a 5 jours',
    contractType: 'Bourse d\'Étude Complète',
    salaryOrStipend: 'Prise en charge à 100% (Frais scolarité + Bourse de vie)',
    degreeRequired: 'Licence ou Bachelor avec Mention',
    description: 'Programme de bourses d\'études pour masters professionnels dans les domaines des énergies renouvelables, agronomie et finance inclusive pour les jeunes professionnels africains.',
    requirements: [
      'Avoir au moins 2 ans d\'expérience professionnelle',
      'Être ressortissant d\'un pays membre de la BAD (Cameroun inclus)',
      'Lettre de motivation solide et projet professionnel d\'impact'
    ],
    officialDocUrl: '#'
  },
  {
    id: 'opp-5',
    title: 'Comptable Général & Gestionnaire de Paie',
    organization: 'Cabinet RH & Audit Partenaire',
    type: 'Emploi',
    location: 'Garoua, Cameroun',
    deadline: '28 Août 2026',
    publishedAt: 'Il y a 4 jours',
    contractType: 'CDI',
    salaryOrStipend: '300 000 - 400 000 FCFA / mois',
    degreeRequired: 'Bac+3 / BTS en Comptabilité & Gestion (CG)',
    description: 'Tenue de la comptabilité générale, déclarations fiscales (DSF, TVA) et gestion des fiches de paie pour un portefeuille de PME dans le Nord Cameroun.',
    requirements: [
      'Maîtrise du logiciel SAGE Comptabilité 100c',
      'Connaissance approfondie du système comptable OHADA révisé',
      'Rigueur et discrétion professionnelle'
    ],
    whatsAppContact: '237699001122'
  },
  {
    id: 'opp-6',
    title: 'Concours d\'Entrée à l\'École Polytechnique de Yaoundé (Niveau 1)',
    organization: 'Université de Yaoundé I - ENSPY',
    type: 'Concours',
    location: 'Centres de Composition : Yaoundé, Douala, Bafoussam, Garoua',
    deadline: '15 Septembre 2026',
    publishedAt: 'Il y a 6 jours',
    contractType: 'Concours d\'Entrée Grande École',
    degreeRequired: 'Baccalauréat C, D, E, F, TI ou GCE A Level',
    description: 'Concours d\'entrée en 1ère année du cycle d\'Ingénieur de Conception à l\'École Nationale Supérieure Polytechnique de Yaoundé (ENSPY).',
    requirements: [
      'Titulaire du Baccalauréat scientifique ou équivalent',
      'Épreuves écrites : Mathématiques, Physique et Culture Générale',
      'Frais de concours payables dans les agences de banque partenaires'
    ],
    officialDocUrl: '#'
  }
];

interface AnnoncesConcoursProps {
  setActiveTab: (tab: string) => void;
  initialSearchQuery?: string;
  initialLocationQuery?: string;
}

export const AnnoncesConcours: React.FC<AnnoncesConcoursProps> = ({
  setActiveTab,
  initialSearchQuery = '',
  initialLocationQuery = ''
}) => {
  const [selectedType, setSelectedType] = useState<'Tous' | 'Emploi' | 'Stage' | 'Concours' | 'Bourse'>('Tous');
  const [searchKeyword, setSearchKeyword] = useState(initialSearchQuery);
  const [searchLocation, setSearchLocation] = useState(initialLocationQuery);
  const [searchCategory, setSearchCategory] = useState('');
  const [contractFilter, setContractFilter] = useState('Tous');
  const [sortOrder, setSortOrder] = useState<'recent' | 'oldest' | 'deadline'>('recent');
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(null);

  const handleSearch = (kw: string, loc: string, cat: string) => {
    setSearchKeyword(kw);
    setSearchLocation(loc);
    setSearchCategory(cat);
  };

  const filteredOpportunities = useMemo(() => {
    let result = mockOpportunities.filter((opp) => {
      // Type Tab filter
      if (selectedType !== 'Tous' && opp.type !== selectedType) return false;
      
      // Contract Type Filter
      if (contractFilter !== 'Tous') {
        if (contractFilter === 'CDI' && !opp.contractType?.includes('CDI')) return false;
        if (contractFilter === 'CDD' && !opp.contractType?.includes('CDD')) return false;
        if (contractFilter === 'Stage' && opp.type !== 'Stage') return false;
        if (contractFilter === 'Fonction Publique' && opp.type !== 'Concours') return false;
        if (contractFilter === 'Bourse' && opp.type !== 'Bourse') return false;
      }

      // Category filter dropdown from SearchBar or selector
      if (searchCategory) {
        if (searchCategory === 'emploi' && opp.type !== 'Emploi') return false;
        if (searchCategory === 'stage' && opp.type !== 'Stage') return false;
        if (searchCategory === 'concours' && opp.type !== 'Concours') return false;
        if (searchCategory === 'bourse' && opp.type !== 'Bourse') return false;
      }

      // Keyword match
      if (searchKeyword.trim() !== '') {
        const query = searchKeyword.toLowerCase();
        const matchesTitle = opp.title.toLowerCase().includes(query);
        const matchesOrg = opp.organization.toLowerCase().includes(query);
        const matchesDesc = opp.description.toLowerCase().includes(query);
        const matchesReq = opp.requirements.some(r => r.toLowerCase().includes(query));
        if (!matchesTitle && !matchesOrg && !matchesDesc && !matchesReq) return false;
      }

      // Location match
      if (searchLocation.trim() !== '') {
        const locQuery = searchLocation.toLowerCase();
        if (!opp.location.toLowerCase().includes(locQuery)) return false;
      }

      return true;
    });

    // Sorting Logic
    if (sortOrder === 'recent') {
      result.sort((a, b) => b.id.localeCompare(a.id));
    } else if (sortOrder === 'oldest') {
      result.sort((a, b) => a.id.localeCompare(b.id));
    } else if (sortOrder === 'deadline') {
      result.sort((a, b) => a.deadline.localeCompare(b.deadline));
    }

    return result;
  }, [selectedType, searchKeyword, searchLocation, searchCategory, contractFilter, sortOrder]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="pb-12"
    >
      
      {/* Header Banner - FULL WIDTH */}
      <PageHeroHeader
        badge="Passerelle Opportunités RH Cameroun"
        title="Annonces d'Emploi,"
        highlightText="Stages & Concours MINFOPRA"
        description="Retrouvez toutes les offres vérifiées des PME camerounaises et les arrêtés officiels des concours administratifs (MINFOPRA, ENAM, Police, Armée) mis à jour quotidiennement."
        image="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1600&auto=format&fit=crop&q=80"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-4">

      {/* SEARCH BAR COMPONENT */}
      <JobSearchBar
        initialKeyword={searchKeyword}
        initialLocation={searchLocation}
        initialCategory={searchCategory}
        onSearch={handleSearch}
      />

      {/* OPPORTUNITY TYPE FILTER TABS */}
      <div className="space-y-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(['Tous', 'Emploi', 'Stage', 'Concours', 'Bourse'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                selectedType === type
                  ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {type === 'Tous' && 'Toutes les opportunités'}
              {type === 'Emploi' && '💼 Offres d\'Emploi (CDI/CDD)'}
              {type === 'Stage' && '🎓 Stages Académiques & Pro'}
              {type === 'Concours' && '📜 Concours Administratifs'}
              {type === 'Bourse' && '🌟 Bourses & Formations'}
            </button>
          ))}
        </div>

        {/* ADVANCED DROPDOWN FILTER & SORTING BAR */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-700">
          <div className="flex flex-wrap items-center gap-3">
            {/* Category Dropdown Filter */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-xs">
              <span className="text-slate-400 font-normal">Catégorie:</span>
              <select
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="bg-transparent text-slate-900 font-extrabold outline-none cursor-pointer"
              >
                <option value="">Toutes les catégories</option>
                <option value="emploi">Télécoms & IT</option>
                <option value="concours">Administration & Droit (MINFOPRA/ENAM)</option>
                <option value="stage">Marketing & Community Management</option>
                <option value="bourse">Énergie, Agriculture & Finance (BAD)</option>
              </select>
            </div>

            {/* Job Type / Contract Dropdown Filter */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-xs">
              <span className="text-slate-400 font-normal">Type de contrat:</span>
              <select
                value={contractFilter}
                onChange={(e) => setContractFilter(e.target.value)}
                className="bg-transparent text-slate-900 font-extrabold outline-none cursor-pointer"
              >
                <option value="Tous">Tous les types de contrat</option>
                <option value="CDI">CDI (Contrat Durée Indéterminée)</option>
                <option value="CDD">CDD (Contrat Durée Déterminée)</option>
                <option value="Stage">Stage Professionnel / Académique</option>
                <option value="Fonction Publique">Fonction Publique Cameroun</option>
                <option value="Bourse">Bourse d'Étude</option>
              </select>
            </div>

            {/* Date Posted / Sort Order Dropdown */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-xs">
              <span className="text-slate-400 font-normal">Trier par:</span>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as any)}
                className="bg-transparent text-emerald-800 font-extrabold outline-none cursor-pointer"
              >
                <option value="recent">📅 Date : Plus récents d'abord</option>
                <option value="oldest">📅 Date : Plus anciens d'abord</option>
                <option value="deadline">⏰ Date limite la plus proche</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-500 font-extrabold bg-white px-3 py-1.5 rounded-xl border border-slate-200">
            <span className="text-orange-600">{filteredOpportunities.length}</span> opportunité(s) affichée(s)
          </div>
        </div>
      </div>

      {/* OPPORTUNITIES GRID */}
      {filteredOpportunities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOpportunities.map((opp) => (
            <motion.div
              key={opp.id}
              whileHover={{ y: -4 }}
              className="bg-white/80 backdrop-blur-xl border border-emerald-500/20 rounded-3xl p-6 flex flex-col justify-between space-y-5 shadow-xl shadow-slate-200/50 hover:border-orange-400 hover:shadow-2xl hover:shadow-orange-500/10 transition-all duration-300 ring-1 ring-emerald-500/5"
            >
              <div className="space-y-3">
                
                {/* Header Badge */}
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold border ${
                    opp.type === 'Emploi' ? 'bg-orange-100 text-orange-800 border-orange-200' :
                    opp.type === 'Stage' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                    opp.type === 'Concours' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                    'bg-purple-100 text-purple-800 border-purple-200'
                  }`}>
                    {opp.type === 'Emploi' ? '💼 Emploi CDI/CDD' :
                     opp.type === 'Stage' ? '🎓 Stage Professionnel' :
                     opp.type === 'Concours' ? '📜 Concours Public' : '🌟 Bourse d\'Études'}
                  </span>

                  {opp.isHot && (
                    <span className="px-2.5 py-0.5 rounded-md bg-red-100 text-red-700 font-extrabold text-[10px] flex items-center gap-1 border border-red-200">
                      <BadgeAlert className="w-3 h-3 text-red-600" /> URGENT
                    </span>
                  )}
                </div>

                {/* Title & Organization */}
                <div>
                  <h3 className="text-lg font-black text-slate-900 leading-snug line-clamp-2">
                    {opp.title}
                  </h3>
                  <p className="text-xs font-bold text-emerald-700 flex items-center gap-1 mt-1">
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{opp.organization}</span>
                  </p>
                </div>

                <p className="text-xs text-slate-600 font-medium line-clamp-3 leading-relaxed">
                  {opp.description}
                </p>

                {/* Meta details */}
                <div className="space-y-1.5 pt-2 text-[11px] text-slate-600 font-semibold border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span className="truncate">{opp.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Limite dépôt : <strong className="text-slate-900">{opp.deadline}</strong></span>
                  </div>
                  {opp.salaryOrStipend && (
                    <div className="flex items-center gap-1.5 text-orange-600 font-extrabold">
                      <Award className="w-3.5 h-3.5 shrink-0" />
                      <span>{opp.salaryOrStipend}</span>
                    </div>
                  )}
                </div>

              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => setSelectedOpportunity(opp)}
                  className="w-full py-2.5 px-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-orange-500/20 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Voir Détails & Postuler</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </motion.div>
          ))}
        </div>
      ) : (
        <div className="bg-white/80 border border-slate-200 rounded-3xl p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mx-auto">
            <Briefcase className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-extrabold text-slate-900">Aucune opportunité ne correspond à votre recherche</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Essayez de réinitialiser les filtres ou de chercher par mots-clés plus larges (ex: "Yaoundé", "Stage", "Comptabilité").
          </p>
          <button
            onClick={() => {
              setSearchKeyword('');
              setSearchLocation('');
              setSearchCategory('');
              setSelectedType('Tous');
            }}
            className="px-6 py-2.5 bg-orange-500 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer"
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
              {/* Close Button */}
              <button
                onClick={() => setSelectedOpportunity(null)}
                className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-orange-100 hover:text-orange-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Modal Header */}
              <div className="space-y-3 pr-8">
                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-orange-100 text-orange-800 border border-orange-200 inline-block">
                  {selectedOpportunity.type} • {selectedOpportunity.contractType || 'Régime Général'}
                </span>
                <h2 className="text-2xl font-black text-slate-900">
                  {selectedOpportunity.title}
                </h2>
                <p className="text-sm font-extrabold text-emerald-700 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" />
                  <span>{selectedOpportunity.organization}</span>
                </p>
              </div>

              {/* Details Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-medium text-slate-700">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">Lieu de travail / Examen</span>
                  <strong className="text-slate-900 font-bold">{selectedOpportunity.location}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">Date limite de candidature</span>
                  <strong className="text-orange-600 font-extrabold">{selectedOpportunity.deadline}</strong>
                </div>
                {selectedOpportunity.degreeRequired && (
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-mono">Niveau de diplôme requis</span>
                    <strong className="text-slate-900 font-bold">{selectedOpportunity.degreeRequired}</strong>
                  </div>
                )}
                {selectedOpportunity.salaryOrStipend && (
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-mono">Rémunération / Avantages</span>
                    <strong className="text-emerald-700 font-extrabold">{selectedOpportunity.salaryOrStipend}</strong>
                  </div>
                )}
              </div>

              {/* Full Description */}
              <div className="space-y-2">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-orange-500" /> Description du Poste / Avis
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  {selectedOpportunity.description}
                </p>
              </div>

              {/* Requirements List */}
              {selectedOpportunity.requirements && selectedOpportunity.requirements.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Exigences & Prérequis
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 font-medium">
                    {selectedOpportunity.requirements.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0"></span>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action Buttons inside Modal */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  onClick={() => {
                    setSelectedOpportunity(null);
                    setActiveTab('admission');
                  }}
                  className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-orange-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Briefcase className="w-4 h-4" />
                  <span>Déposer mon CV pour ce poste</span>
                </button>

                {selectedOpportunity.whatsAppContact && (
                  <a
                    href={`https://wa.me/${selectedOpportunity.whatsAppContact}?text=${encodeURIComponent(`Bonjour, je souhaite postuler pour l'offre: ${selectedOpportunity.title}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer"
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

      </div>
    </motion.div>
  );
};
