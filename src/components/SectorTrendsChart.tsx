import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { TrendingUp, ArrowRight, MapPin, BarChart3 } from 'lucide-react';
import { safeFetchJson } from '../lib/api';
import { CAMEROON_SECTORS } from '../data/searchConstants';
import type { OpportunityItem } from '../types';

type CityScope = 'Cameroun' | 'Douala' | 'Yaoundé' | 'Bafoussam' | 'Garoua & Nord';
type MetricMode = 'offers' | 'growth' | 'contracts';

interface SectorBaseDatum {
  sector: string;
  shortLabel: string;
  baseOffers: Record<CityScope, number>;
  growthPct: Record<CityScope, number>;
  cdiSharePct: number;
  stageSharePct: number;
  topRoles: string;
}

const SECTOR_MARKET_DATA: SectorBaseDatum[] = [
  {
    sector: 'Informatique & Télécoms',
    shortLabel: 'IT & Télécoms',
    baseOffers: { Cameroun: 168, Douala: 76, Yaoundé: 64, Bafoussam: 16, 'Garoua & Nord': 12 },
    growthPct: { Cameroun: 34, Douala: 38, Yaoundé: 31, Bafoussam: 22, 'Garoua & Nord': 18 },
    cdiSharePct: 58,
    stageSharePct: 26,
    topRoles: 'Développeurs Web/Mobile, Réseaux, Support IT, Data',
  },
  {
    sector: 'Commerce, Vente & Marketing',
    shortLabel: 'Commerce & Vente',
    baseOffers: { Cameroun: 194, Douala: 92, Yaoundé: 58, Bafoussam: 26, 'Garoua & Nord': 18 },
    growthPct: { Cameroun: 29, Douala: 32, Yaoundé: 26, Bafoussam: 28, 'Garoua & Nord': 24 },
    cdiSharePct: 52,
    stageSharePct: 22,
    topRoles: 'Commerciaux B2B, Chefs de Rayon, Digital Marketing',
  },
  {
    sector: 'BTP, Transport & Logistique',
    shortLabel: 'BTP & Logistique',
    baseOffers: { Cameroun: 152, Douala: 84, Yaoundé: 38, Bafoussam: 14, 'Garoua & Nord': 16 },
    growthPct: { Cameroun: 27, Douala: 33, Yaoundé: 21, Bafoussam: 19, 'Garoua & Nord': 25 },
    cdiSharePct: 49,
    stageSharePct: 19,
    topRoles: 'Logisticiens Portuaires, Conducteurs Travaux, Transitaires',
  },
  {
    sector: 'Finance, Banque & Comptabilité',
    shortLabel: 'Finance & Banque',
    baseOffers: { Cameroun: 126, Douala: 62, Yaoundé: 44, Bafoussam: 12, 'Garoua & Nord': 8 },
    growthPct: { Cameroun: 21, Douala: 24, Yaoundé: 22, Bafoussam: 16, 'Garoua & Nord': 14 },
    cdiSharePct: 68,
    stageSharePct: 20,
    topRoles: 'Comptables, Auditeurs, Chargés de Clientèle Microfinance',
  },
  {
    sector: 'Agroalimentaire & Industrie',
    shortLabel: 'Agro & Industrie',
    baseOffers: { Cameroun: 118, Douala: 48, Yaoundé: 24, Bafoussam: 28, 'Garoua & Nord': 18 },
    growthPct: { Cameroun: 25, Douala: 22, Yaoundé: 19, Bafoussam: 34, 'Garoua & Nord': 29 },
    cdiSharePct: 54,
    stageSharePct: 24,
    topRoles: 'Ingénieurs Qualité, Techniciens Production, Agronomes',
  },
  {
    sector: 'Santé & Éducation',
    shortLabel: 'Santé & Éducation',
    baseOffers: { Cameroun: 96, Douala: 32, Yaoundé: 38, Bafoussam: 14, 'Garoua & Nord': 12 },
    growthPct: { Cameroun: 22, Douala: 20, Yaoundé: 25, Bafoussam: 18, 'Garoua & Nord': 24 },
    cdiSharePct: 61,
    stageSharePct: 23,
    topRoles: 'Infirmiers Diplômés, Enseignants, Coordinateurs ONG',
  },
  {
    sector: 'Énergie & Mines',
    shortLabel: 'Énergie & Mines',
    baseOffers: { Cameroun: 74, Douala: 36, Yaoundé: 18, Bafoussam: 8, 'Garoua & Nord': 12 },
    growthPct: { Cameroun: 26, Douala: 28, Yaoundé: 19, Bafoussam: 15, 'Garoua & Nord': 31 },
    cdiSharePct: 63,
    stageSharePct: 16,
    topRoles: 'Électrotechniciens, Techniciens Solaire, HSE',
  },
  {
    sector: 'Administration & Fonction Publique',
    shortLabel: 'Administration',
    baseOffers: { Cameroun: 88, Douala: 24, Yaoundé: 46, Bafoussam: 10, 'Garoua & Nord': 8 },
    growthPct: { Cameroun: 16, Douala: 14, Yaoundé: 21, Bafoussam: 12, 'Garoua & Nord': 15 },
    cdiSharePct: 72,
    stageSharePct: 18,
    topRoles: 'Assistants de Direction, Juristes, Concours ENAM/MINFOPRA',
  },
];

const CITY_SCOPES: CityScope[] = ['Cameroun', 'Douala', 'Yaoundé', 'Bafoussam', 'Garoua & Nord'];

interface ChartRow {
  sector: string;
  shortLabel: string;
  offers: number;
  growth: number;
  cdiOffers: number;
  otherOffers: number;
  topRoles: string;
}

interface SectorTrendsChartProps {
  onSelectSector?: (sector: string) => void;
  compact?: boolean;
}

export const SectorTrendsChart: React.FC<SectorTrendsChartProps> = ({
  onSelectSector,
  compact = false,
}) => {
  const [cityScope, setCityScope] = useState<CityScope>('Cameroun');
  const [metricMode, setMetricMode] = useState<MetricMode>('offers');
  const [selectedSector, setSelectedSector] = useState<string>('Commerce, Vente & Marketing');
  const [liveOpps, setLiveOpps] = useState<OpportunityItem[]>([]);

  useEffect(() => {
    let active = true;
    safeFetchJson('/api/opportunities').then((res) => {
      if (active && res?.success && Array.isArray(res.opportunities)) {
        setLiveOpps(res.opportunities);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const chartData = useMemo<ChartRow[]>(() => {
    const liveCountBySector = new Map<string, number>();

    for (const opp of liveOpps) {
      const oppLoc = (opp.location || '').toLowerCase();
      const matchesCity =
        cityScope === 'Cameroun' ||
        (cityScope === 'Garoua & Nord'
          ? oppLoc.includes('garoua') || oppLoc.includes('maroua') || oppLoc.includes('ngaound')
          : oppLoc.includes(cityScope.toLowerCase()));

      if (!matchesCity) continue;

      const sec = opp.sector && CAMEROON_SECTORS.includes(opp.sector as any)
        ? opp.sector
        : 'Commerce, Vente & Marketing';
      liveCountBySector.set(sec, (liveCountBySector.get(sec) || 0) + 1);
    }

    return SECTOR_MARKET_DATA.map((item) => {
      const extra = liveCountBySector.get(item.sector) || 0;
      const offers = item.baseOffers[cityScope] + extra;
      const growth = item.growthPct[cityScope];
      const cdiOffers = Math.round((offers * item.cdiSharePct) / 100);
      const otherOffers = Math.max(0, offers - cdiOffers);

      return {
        sector: item.sector,
        shortLabel: item.shortLabel,
        offers,
        growth,
        cdiOffers,
        otherOffers,
        topRoles: item.topRoles,
      };
    }).sort((a, b) =>
      metricMode === 'growth' ? b.growth - a.growth : b.offers - a.offers
    );
  }, [cityScope, liveOpps, metricMode]);

  const activeRow =
    chartData.find((d) => d.sector === selectedSector) || chartData[0];

  const totalScopeOffers = useMemo(
    () => chartData.reduce((acc, row) => acc + row.offers, 0),
    [chartData]
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white border border-slate-200/90 neon-emerald-ring rounded-3xl p-5 sm:p-7 space-y-6 relative overflow-hidden"
    >
      <div className="absolute top-0 left-0 right-0 h-[2px] neon-emerald-line" />

      {/* Header & Metric Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Baromètre de l'Emploi au Cameroun</span>
          </div>
          <h2 className={`${compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'} font-bold text-slate-900`}>
            Secteurs qui recrutent le plus
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Analysez les opportunités actives et la progression des embauches par bassin économique. Cliquez sur une barre pour explorer les offres du secteur.
          </p>
        </div>

        {/* Metric View Selector */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start lg:self-auto">
          {(
            [
              { id: 'offers', label: 'Offres actives' },
              { id: 'growth', label: 'Croissance (%)' },
              { id: 'contracts', label: 'CDI vs CDD/Stages' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setMetricMode(mode.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                metricMode === mode.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* City Filter + Live Summary Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 mr-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            Bassin :
          </span>
          {CITY_SCOPES.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setCityScope(city)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap border ${
                cityScope === city
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {city === 'Cameroun' ? 'Tout le Cameroun' : city}
            </button>
          ))}
        </div>

        <div className="text-xs font-medium text-slate-500 font-mono tabular-nums">
          Total suivi ({cityScope}) :{' '}
          <span className="font-bold text-slate-900">{totalScopeOffers} offres</span>
        </div>
      </div>

      {/* Interactive Recharts Container */}
      <div className="w-full h-[320px] sm:h-[360px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 8, right: 24, left: 8, bottom: 8 }}
            onClick={(state: any) => {
              const clickedLabel = state?.activeLabel;
              if (clickedLabel) {
                const match = chartData.find((d) => d.shortLabel === clickedLabel);
                if (match) setSelectedSector(match.sector);
              }
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'Poppins, sans-serif' }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
              unit={metricMode === 'growth' ? '%' : ''}
            />
            <YAxis
              type="category"
              dataKey="shortLabel"
              width={132}
              tick={{ fill: '#1e293b', fontSize: 11, fontWeight: 600, fontFamily: 'Poppins, sans-serif' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(16, 185, 129, 0.06)' }}
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const row = payload[0].payload as ChartRow;
                return (
                  <div className="bg-slate-900 text-white px-3.5 py-2.5 rounded-xl shadow-xl border border-emerald-500/30 text-xs space-y-1 max-w-[260px]">
                    <p className="font-bold text-emerald-300">{row.sector}</p>
                    <p className="font-mono tabular-nums text-slate-100">
                      {row.offers} offres actives · +{row.growth}% demande
                    </p>
                    <p className="font-mono tabular-nums text-[11px] text-slate-300">
                      CDI : {row.cdiOffers} / CDD & Stages : {row.otherOffers}
                    </p>
                    <p className="text-[11px] text-slate-400 pt-0.5">{row.topRoles}</p>
                  </div>
                );
              }}
            />

            {metricMode === 'contracts' ? (
              <>
                <Bar
                  dataKey="cdiOffers"
                  name="CDI"
                  stackId="a"
                  fill="#059669"
                  radius={[0, 0, 0, 0]}
                  barSize={20}
                  className="cursor-pointer"
                />
                <Bar
                  dataKey="otherOffers"
                  name="CDD / Stages"
                  stackId="a"
                  fill="#6ee7b7"
                  radius={[0, 6, 6, 0]}
                  barSize={20}
                  className="cursor-pointer"
                />
              </>
            ) : (
              <Bar
                dataKey={metricMode === 'growth' ? 'growth' : 'offers'}
                radius={[0, 6, 6, 0]}
                barSize={22}
                className="cursor-pointer"
              >
                {chartData.map((entry) => {
                  const isSelected = entry.sector === activeRow?.sector;
                  return (
                    <Cell
                      key={entry.sector}
                      fill={isSelected ? '#059669' : '#34d399'}
                      fillOpacity={isSelected ? 1 : 0.78}
                    />
                  );
                })}
              </Bar>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Selected Sector Detail & Action Footer */}
      {activeRow && (
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-bold text-slate-900">{activeRow.sector}</span>
              <span className="text-slate-400">·</span>
              <span className="font-mono tabular-nums font-semibold text-emerald-700">
                {activeRow.offers} offres ({cityScope})
              </span>
              <span className="text-slate-400">·</span>
              <span className="font-mono tabular-nums text-slate-600">
                +{activeRow.growth}% sur 12 mois
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Métiers demandés : {activeRow.topRoles}
            </p>
          </div>

          {onSelectSector && (
            <button
              type="button"
              onClick={() => onSelectSector(activeRow.sector)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl neon-emerald-btn transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>Voir les offres du secteur</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </motion.section>
  );
};
