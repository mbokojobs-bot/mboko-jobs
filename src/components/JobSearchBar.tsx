import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Filter, TrendingUp, X, Building2, ChevronRight } from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface JobSearchBarProps {
  initialKeyword?: string;
  initialLocation?: string;
  initialCategory?: string;
  onSearch: (keywords: string, location: string, category: string) => void;
  className?: string;
}

interface SuggestionItem {
  id: string;
  text: string;
  subtext?: string;
  type: 'title' | 'location' | 'organization';
}

export const JobSearchBar: React.FC<JobSearchBarProps> = ({
  initialKeyword = '',
  initialLocation = '',
  initialCategory = '',
  onSearch,
  className = ''
}) => {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [location, setLocation] = useState(initialLocation);
  const [category, setCategory] = useState(initialCategory);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [firestoreItems, setFirestoreItems] = useState<SuggestionItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Default seed dataset for instantaneous autocomplete
  const defaultSuggestions: SuggestionItem[] = [
    { id: 's1', text: 'Ingénieur Réseaux & Sécurité Télécom', subtext: 'Emploi - Kumba Tech', type: 'title' },
    { id: 's2', text: 'Concours Direct MINFOPRA', subtext: 'Concours - Fonction Publique', type: 'title' },
    { id: 's3', text: 'Administrateurs Civils ENAM', subtext: 'Concours - Yaoundé', type: 'title' },
    { id: 's4', text: 'Stage Marketing & Community Manager', subtext: 'Stage - Simbock Agro', type: 'title' },
    { id: 's5', text: 'Bourse d\'Étude BAD', subtext: 'Bourse Internationale', type: 'title' },
    { id: 's6', text: 'Comptable Général & SAGE 100c', subtext: 'Emploi - Garoua', type: 'title' },
    { id: 's7', text: 'Polytechnique ENSPY Yaoundé', subtext: 'Concours Grande École', type: 'title' },
    { id: 's8', text: 'Douala - Akwa', subtext: 'Ville - Littoral', type: 'location' },
    { id: 's9', text: 'Yaoundé - Bastos', subtext: 'Ville - Centre', type: 'location' },
    { id: 's10', text: 'Garoua, Cameroun', subtext: 'Ville - Nord', type: 'location' }
  ];

  // Subscribe to real-time Firestore opportunities data
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'opportunities'), (snapshot) => {
      const items: SuggestionItem[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.title) {
          items.push({
            id: docSnap.id + '-title',
            text: data.title,
            subtext: `${data.type || 'Annonce'} - ${data.organization || 'Entreprise'}`,
            type: 'title'
          });
        }
        if (data.location && !items.some(i => i.text === data.location)) {
          items.push({
            id: docSnap.id + '-loc',
            text: data.location,
            subtext: 'Localisation',
            type: 'location'
          });
        }
      });
      setFirestoreItems(items);
    }, (err) => {
      console.warn('Erreur chargement suggestions:', err);
    });

    return () => unsubscribe();
  }, []);

  // Combine Firestore suggestions with fallback
  const allSuggestions = [...firestoreItems, ...defaultSuggestions];

  // Filter matching suggestions based on keyword input
  const filteredSuggestions = keyword.trim().length >= 1
    ? allSuggestions.filter(item => 
        item.text.toLowerCase().includes(keyword.toLowerCase().trim()) ||
        (item.subtext && item.subtext.toLowerCase().includes(keyword.toLowerCase().trim()))
      ).slice(0, 6)
    : [];

  // Close dropdown when clicking outside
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
    onSearch(keyword, location, category);
  };

  const handleSelectSuggestion = (item: SuggestionItem) => {
    if (item.type === 'location') {
      setLocation(item.text);
      onSearch(keyword, item.text, category);
    } else {
      setKeyword(item.text);
      onSearch(item.text, location, category);
    }
    setShowSuggestions(false);
  };

  const handleClear = () => {
    setKeyword('');
    setLocation('');
    setCategory('');
    setShowSuggestions(false);
    onSearch('', '', '');
  };

  const popularTags = [
    'Concours MINFOPRA',
    'Stages Douala',
    'Ingénieur Télécom',
    'Comptabilité',
    'Commercial',
    'Infirmier / Santé',
    'Bourses d\'Études'
  ];

  const locationsList = [
    'Toutes les villes',
    'Yaoundé',
    'Douala',
    'Garoua',
    'Bafoussam',
    'Bamenda',
    'Kribi',
    'Buea',
    'Maroua',
    'En ligne / Télétravail'
  ];

  const categoriesList = [
    { value: '', label: 'Toutes les catégories' },
    { value: 'emploi', label: "Offres d'Emploi & CDI/CDD" },
    { value: 'stage', label: 'Stages Académiques & Pro' },
    { value: 'concours', label: 'Concours Administratifs (Fonction Publique)' },
    { value: 'bourse', label: "Bourses d'Études & Formations" }
  ];

  return (
    <div className={`bg-white/90 backdrop-blur-xl border border-emerald-500/30 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-emerald-500/10 ring-1 ring-emerald-500/20 ${className}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          
          {/* Keyword Search Input with Real-time Autocomplete */}
          <div className="md:col-span-5 relative" ref={dropdownRef}>
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-orange-500">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Métier, compétence, entreprise ou concours..."
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs sm:text-sm text-slate-900 font-semibold focus:outline-none focus:border-orange-500 focus:bg-white transition"
            />

            {/* Real-time Autocomplete Suggestions Dropdown */}
            {showSuggestions && filteredSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden divide-y divide-slate-100 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-3 py-2 bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                  <span>Suggestions en direct</span>
                  <span className="text-orange-600 font-bold">{filteredSuggestions.length} résultats</span>
                </div>
                {filteredSuggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-orange-50/80 transition flex items-center justify-between group cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.type === 'location' ? (
                        <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg shrink-0">
                          <MapPin className="w-3.5 h-3.5" />
                        </div>
                      ) : (
                        <div className="p-1.5 bg-orange-100 text-orange-600 rounded-lg shrink-0">
                          <Building2 className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <div className="truncate">
                        <div className="text-xs font-bold text-slate-800 group-hover:text-orange-600 truncate">
                          {item.text}
                        </div>
                        {item.subtext && (
                          <div className="text-[10px] text-slate-500 truncate">
                            {item.subtext}
                          </div>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-orange-500 shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Location Dropdown */}
          <div className="md:col-span-3 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600">
              <MapPin className="w-5 h-5" />
            </div>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs sm:text-sm text-slate-800 font-semibold focus:outline-none focus:border-orange-500 focus:bg-white transition appearance-none cursor-pointer"
            >
              <option value="">Toutes les villes (Cameroun)</option>
              {locationsList.map((loc) => (
                <option key={loc} value={loc === 'Toutes les villes' ? '' : loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* Category Filter Dropdown */}
          <div className="md:col-span-2 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-orange-500">
              <Filter className="w-4 h-4" />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full pl-9 pr-3 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs text-slate-800 font-semibold focus:outline-none focus:border-orange-500 focus:bg-white transition appearance-none cursor-pointer"
            >
              {categoriesList.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Action Buttons */}
          <div className="md:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              className="w-full py-3 px-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold rounded-2xl text-xs sm:text-sm shadow-md shadow-orange-500/20 hover:scale-[1.02] active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              <span>Chercher</span>
            </button>

            {(keyword || location || category) && (
              <button
                type="button"
                onClick={handleClear}
                className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl transition cursor-pointer"
                title="Effacer la recherche"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>

        {/* Popular Search Tags */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
          <span className="text-[11px] font-extrabold text-slate-500 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-orange-500" />
            Tendances :
          </span>
          {popularTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                setKeyword(tag);
                onSearch(tag, location, category);
              }}
              className="text-[11px] bg-slate-100 hover:bg-orange-100 hover:text-orange-700 text-slate-700 font-bold px-2.5 py-1 rounded-lg border border-slate-200/80 transition cursor-pointer"
            >
              {tag}
            </button>
          ))}
        </div>

      </form>
    </div>
  );
};
