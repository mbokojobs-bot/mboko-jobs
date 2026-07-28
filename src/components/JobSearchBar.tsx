import React, { useState } from 'react';
import { Search, MapPin, Filter, Sparkles, X } from 'lucide-react';

interface JobSearchBarProps {
  initialKeyword?: string;
  initialLocation?: string;
  initialCategory?: string;
  onSearch: (keywords: string, location: string, category: string) => void;
  className?: string;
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(keyword, location, category);
  };

  const handleClear = () => {
    setKeyword('');
    setLocation('');
    setCategory('');
    onSearch('', '', '');
  };

  const popularTags = [
    'Concours MINFOPRA',
    'Stages Douala',
    'Ingénieur Télécom',
    'Comptabilité',
    'Commercial',
    'Infirmier / Santé',
    'Bourses 2026'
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
          
          {/* Keyword Search Input */}
          <div className="md:col-span-5 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-orange-500">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Métier, compétence, entreprise ou concours..."
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs sm:text-sm text-slate-900 font-semibold focus:outline-none focus:border-orange-500 focus:bg-white transition"
            />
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
            <Sparkles className="w-3.5 h-3.5 text-orange-500" />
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
