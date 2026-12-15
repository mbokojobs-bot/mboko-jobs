import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Briefcase, Building2, TrendingUp, X, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, query, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  CAMEROON_CONTRACT_TYPES,
  CAMEROON_SECTORS,
  CAMEROON_CITIES,
} from '../data/searchConstants';

interface JobSearchBarProps {
  initialKeyword?: string;
  initialLocation?: string;
  initialContractType?: string;
  initialSector?: string;
  onSearch: (keywords: string, location: string, contractType: string, sector: string) => void;
  className?: string;
}

interface SuggestionItem {
  id: string;
  text: string;
  subtext?: string;
  type: 'title' | 'location';
}

const DEFAULT_SUGGESTIONS: SuggestionItem[] = [
  { id: 's1', text: 'Ingénieur Réseaux & Sécurité Télécom', subtext: 'CDI • Informatique & Télécoms', type: 'title' },
  { id: 's2', text: 'Concours Direct MINFOPRA', subtext: 'Fonction Publique • Administration', type: 'title' },
  { id: 's3', text: 'Comptable Général & SAGE 100c', subtext: 'CDI • Finance, Banque & Comptabilité', type: 'title' },
  { id: 's4', text: 'Assistant Marketing & Community Manager', subtext: 'Stage • Commerce, Vente & Marketing', type: 'title' },
  { id: 's5', text: 'Conducteur de Travaux Génie Civil', subtext: 'CDD • BTP, Transport & Logistique', type: 'title' },
  { id: 's6', text: 'Technicien Maintenance Industrielle Agro', subtext: 'CDI • Agroalimentaire & Industrie', type: 'title' },
  { id: 's7', text: 'Douala', subtext: 'Littoral, Cameroun', type: 'location' },
  { id: 's8', text: 'Yaoundé', subtext: 'Centre, Cameroun', type: 'location' },
  { id: 's9', text: 'Garoua', subtext: 'Nord, Cameroun', type: 'location' },
  { id: 's10', text: 'Bafoussam', subtext: 'Ouest, Cameroun', type: 'location' },
];

const QUICK_SEARCH_PRESETS = [
  { label: 'CDI Douala', kw: '', loc: 'Douala', ct: 'CDI', sec: '' },
  { label: 'Stage Yaoundé', kw: '', loc: 'Yaoundé', ct: 'Stage', sec: '' },
  { label: 'Concours MINFOPRA', kw: 'MINFOPRA', loc: '', ct: 'Fonction Publique', sec: 'Administration & Fonction Publique' },
  { label: 'Informatique & Télécoms', kw: '', loc: '', ct: 'Tous', sec: 'Informatique & Télécoms' },
  { label: 'Finance & Comptabilité', kw: '', loc: '', ct: 'Tous', sec: 'Finance, Banque & Comptabilité' },
  { label: 'BTP & Logistique', kw: '', loc: '', ct: 'Tous', sec: 'BTP, Transport & Logistique' },
];

export const JobSearchBar: React.FC<JobSearchBarProps> = ({
  initialKeyword = '',
  initialLocation = '',
  initialContractType = 'Tous',
  initialSector = '',
  onSearch,
  className = '',
}) => {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [location, setLocation] = useState(initialLocation);
  const [contractType, setContractType] = useState(initialContractType || 'Tous');
  const [sector, setSector] = useState(initialSector);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [firestoreItems, setFirestoreItems] = useState<SuggestionItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setKeyword(initialKeyword);
  }, [initialKeyword]);

  useEffect(() => {
    setLocation(initialLocation);
  }, [initialLocation]);

  useEffect(() => {
    setContractType(initialContractType || 'Tous');
  }, [initialContractType]);

  useEffect(() => {
    setSector(initialSector);
  }, [initialSector]);

  useEffect(() => {
    const opportunitiesQuery = query(collection(db, 'opportunities'), limit(40));
    const unsubscribe = onSnapshot(
      opportunitiesQuery,
      (snapshot) => {
        const items: SuggestionItem[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.title) {
            items.push({
              id: `${docSnap.id}-title`,
              text: data.title,
              subtext: `${data.contractType || data.type || 'Offre'} • ${data.sector || data.organization || 'Cameroun'}`,
              type: 'title',
            });
          }
          if (data.location && !items.some((i) => i.text === data.location)) {
            items.push({
              id: `${docSnap.id}-loc`,
              text: data.location,
              subtext: 'Localisation',
              type: 'location',
            });
          }
        });
        setFirestoreItems(items);
      },
      (err) => {
        console.warn('Erreur chargement suggestions:', err);
      }
    );

    return () => unsubscribe();
  }, []);

  const allSuggestions = [...firestoreItems, ...DEFAULT_SUGGESTIONS];

  const filteredSuggestions =
    keyword.trim().length >= 1
      ? allSuggestions
          .filter(
            (item) =>
              item.text.toLowerCase().includes(keyword.toLowerCase().trim()) ||
              (item.subtext && item.subtext.toLowerCase().includes(keyword.toLowerCase().trim()))
          )
          .slice(0, 6)
      : [];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    onSearch(keyword, location, contractType, sector);
  };

  const handleSelectSuggestion = (item: SuggestionItem) => {
    if (item.type === 'location') {
      setLocation(item.text);
      onSearch(keyword, item.text, contractType, sector);
    } else {
      setKeyword(item.text);
      onSearch(item.text, location, contractType, sector);
    }
    setShowSuggestions(false);
  };

  const handleClear = () => {
    setKeyword('');
    setLocation('');
    setContractType('Tous');
    setSector('');
    setShowSuggestions(false);
    onSearch('', '', 'Tous', '');
  };

  const hasActiveFilters = Boolean(
    keyword.trim() || location || (contractType && contractType !== 'Tous') || sector
  );

  return (
    <div
      className={`bg-white/95 backdrop-blur-xl border border-emerald-500/25 rounded-3xl p-4 sm:p-6 shadow-xl shadow-emerald-950/5 ring-1 ring-emerald-500/10 ${className}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Keyword Search Input with Real-time Autocomplete */}
          <div className="md:col-span-5 relative" ref={dropdownRef}>
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600">
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Poste, compétence, entreprise ou concours..."
              aria-label="Mots-clés de recherche"
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 font-semibold focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 transition"
            />

            <AnimatePresence>
              {showSuggestions && filteredSuggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden divide-y divide-slate-100"
                >
                  <div className="px-3.5 py-2 bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                    <span>Suggestions correspondantes</span>
                    <span className="text-emerald-700 font-bold tabular-nums">
                      {filteredSuggestions.length} résultat(s)
                    </span>
                  </div>
                  {filteredSuggestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSuggestion(item)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-emerald-50/80 transition flex items-center justify-between group cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg shrink-0">
                          {item.type === 'location' ? (
                            <MapPin className="w-3.5 h-3.5" />
                          ) : (
                            <Building2 className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="truncate">
                          <div className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 truncate">
                            {item.text}
                          </div>
                          {item.subtext && (
                            <div className="text-[10px] text-slate-500 truncate">{item.subtext}</div>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-600 shrink-0 ml-2" />
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* City / Location Dropdown */}
          <div className="md:col-span-3 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600">
              <MapPin className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              aria-label="Ville ou région au Cameroun"
              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-800 font-semibold focus:outline-none focus:border-emerald-600 focus:bg-white transition appearance-none cursor-pointer"
            >
              <option value="">Toutes les villes (Cameroun)</option>
              {CAMEROON_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Contract Type Dropdown */}
          <div className="md:col-span-2 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600">
              <Briefcase className="w-4 h-4" />
            </div>
            <select
              value={contractType}
              onChange={(e) => setContractType(e.target.value)}
              aria-label="Type de contrat"
              className="w-full pl-9 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 font-semibold focus:outline-none focus:border-emerald-600 focus:bg-white transition appearance-none cursor-pointer"
            >
              <option value="Tous">Tous contrats</option>
              {CAMEROON_CONTRACT_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </div>

          {/* Action Buttons */}
          <div className="md:col-span-2 flex items-center gap-2">
            <motion.button
              type="submit"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs sm:text-sm neon-emerald-btn transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              <span>Chercher</span>
            </motion.button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClear}
                className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl transition cursor-pointer shrink-0"
                title="Réinitialiser la recherche"
                aria-label="Réinitialiser la recherche"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Sector Selector + Popular Quick Presets */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="relative sm:min-w-[280px]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600">
              <Building2 className="w-4 h-4" />
            </div>
            <select
              value={sector}
              onChange={(e) => {
                const nextSector = e.target.value;
                setSector(nextSector);
                onSearch(keyword, location, contractType, nextSector);
              }}
              aria-label="Secteur d'activité au Cameroun"
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-bold focus:outline-none focus:border-emerald-600 focus:bg-white transition cursor-pointer"
            >
              <option value="">Tous les secteurs d'activité (Cameroun)</option>
              {CAMEROON_SECTORS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold text-slate-500 flex items-center gap-1 mr-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              Recherches fréquentes :
            </span>
            {QUICK_SEARCH_PRESETS.map((preset) => (
              <motion.button
                key={preset.label}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setKeyword(preset.kw);
                  setLocation(preset.loc);
                  setContractType(preset.ct);
                  setSector(preset.sec);
                  onSearch(preset.kw, preset.loc, preset.ct, preset.sec);
                }}
                className="text-[11px] bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 text-slate-700 font-bold px-2.5 py-1 rounded-lg border border-slate-200/80 transition cursor-pointer"
              >
                {preset.label}
              </motion.button>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
};
