import React, { useEffect, useState, useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { FileCheck, Building2, MapPin, Award } from 'lucide-react';

interface StatItem {
  id: string;
  label: string;
  subLabel: string;
  value: number;
  suffix?: string;
  icon: React.ElementType;
}

const statsData: StatItem[] = [
  {
    id: 'cvs',
    label: 'CVs qualifiés & déposés',
    subLabel: 'Transmis aux recruteurs à Yaoundé & Douala',
    value: 1250,
    suffix: '+',
    icon: FileCheck,
  },
  {
    id: 'pme',
    label: 'Entreprises & PME Partenaires',
    subLabel: 'Télécoms, BTP, Commerce & Services',
    value: 180,
    suffix: '+',
    icon: Building2,
  },
  {
    id: 'recruited',
    label: 'Recrutements & Stages Validés',
    subLabel: 'Candidats insérés en entreprise',
    value: 490,
    suffix: '+',
    icon: Award,
  },
  {
    id: 'regions',
    label: 'Régions Couvertes au Cameroun',
    subLabel: 'Du Centre au Littoral, Ouest & Grand-Nord',
    value: 10,
    suffix: '/10',
    icon: MapPin,
  },
];

interface CounterProps {
  value: number;
  suffix?: string;
}

const AnimatedNumber: React.FC<CounterProps> = ({ value, suffix = '' }) => {
  const [displayValue, setDisplayValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-40px' });

  useEffect(() => {
    if (!isInView) return;

    const duration = 1800;
    const startTime = performance.now();

    const animateCount = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(easeOut * value);

      setDisplayValue(current);

      if (progress < 1) {
        requestAnimationFrame(animateCount);
      } else {
        setDisplayValue(value);
      }
    };

    requestAnimationFrame(animateCount);
  }, [isInView, value]);

  return (
    <span ref={ref} className="font-mono font-black tabular-nums">
      {displayValue.toLocaleString('fr-FR')}
      {suffix}
    </span>
  );
};

export const StatsSection: React.FC = () => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="py-12 bg-slate-50/70 relative overflow-hidden my-6 rounded-3xl border border-slate-200/80 shadow-xs"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 font-mono mb-2">
            Impact Réel & Proximité Cameroun
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-sans">
            Des chiffres qui prouvent notre <span className="text-emerald-600">engagement RH</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 font-normal">
            Mboko Jobs connecte en temps réel les talents camerounais et les opportunités d'emploi des PME locales.
          </p>
        </div>

        {/* Counter Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {statsData.map((stat, idx) => {
            const Icon = stat.icon;

            return (
              <motion.div
                key={stat.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.42, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="p-6 rounded-2xl border border-emerald-500/20 neon-emerald-ring bg-white transition duration-300"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center p-2.5 shadow-xs bg-emerald-50 text-emerald-600 border border-emerald-200/80 mb-5">
                  <Icon className="w-6 h-6" />
                </div>

                <div className="text-3xl sm:text-4xl font-bold tracking-tight mb-1 text-emerald-700">
                  <AnimatedNumber value={stat.value} suffix={stat.suffix} />
                </div>

                <h3 className="text-sm font-bold text-slate-900 font-sans">
                  {stat.label}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1 font-normal leading-relaxed">
                  {stat.subLabel}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
};
