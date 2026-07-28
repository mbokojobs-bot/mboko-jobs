import React, { useEffect, useState, useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { FileCheck, Building2, Users, MapPin, Award, CheckCircle2 } from 'lucide-react';

interface StatItem {
  id: string;
  label: string;
  subLabel: string;
  value: number;
  suffix?: string;
  icon: React.ElementType;
  color: 'emerald' | 'orange';
}

const statsData: StatItem[] = [
  {
    id: 'cvs',
    label: 'CVs qualifiés & déposés',
    subLabel: 'Transmis aux recruteurs à Yaoundé & Douala',
    value: 1250,
    suffix: '+',
    icon: FileCheck,
    color: 'emerald',
  },
  {
    id: 'pme',
    label: 'Entreprises & PME Partenaires',
    subLabel: 'Télécoms, BTP, Commerce & Services',
    value: 180,
    suffix: '+',
    icon: Building2,
    color: 'orange',
  },
  {
    id: 'recruited',
    label: 'Recrutements & Stages Validés',
    subLabel: 'Candidats insérés en entreprise',
    value: 490,
    suffix: '+',
    icon: Award,
    color: 'emerald',
  },
  {
    id: 'regions',
    label: 'Régions Couvertes au Cameroun',
    subLabel: 'Du Centre au Littoral, Ouest & Grand-Nord',
    value: 10,
    suffix: '/10',
    icon: MapPin,
    color: 'orange',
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

    let start = 0;
    const duration = 2000; // 2 seconds
    const startTime = performance.now();

    const animateCount = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Smooth easeOutCubic curve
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
    <span ref={ref} className="font-mono font-black">
      {displayValue.toLocaleString()}
      {suffix}
    </span>
  );
};

export const StatsSection: React.FC = () => {
  return (
    <section className="py-12 bg-gradient-to-b from-white via-slate-50 to-white relative overflow-hidden my-6 rounded-3xl border border-slate-200/80 shadow-xs">
      {/* Subtle background decoration */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-200/80 rounded-full text-emerald-800 text-xs font-extrabold mb-3">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Impact Réel & Proximité Cameroun</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-sans">
            Des chiffres qui prouvent notre <span className="text-orange-500">engagement RH</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 font-medium">
            Mboko Jobs connecte en temps réel les talents camerounais et les opportunités d'emploi des PME locales.
          </p>
        </div>

        {/* Counter Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {statsData.map((stat, idx) => {
            const Icon = stat.icon;
            const isEmerald = stat.color === 'emerald';

            return (
              <motion.div
                key={stat.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
                className={`p-6 rounded-2xl border bg-white/90 backdrop-blur-md shadow-lg transition duration-300 hover:-translate-y-1 ${
                  isEmerald
                    ? 'border-emerald-500/20 shadow-emerald-900/5 hover:border-emerald-500/40'
                    : 'border-orange-500/20 shadow-orange-900/5 hover:border-orange-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center p-2.5 shadow-sm ${
                      isEmerald
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                        : 'bg-orange-50 text-orange-600 border border-orange-200'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                      isEmerald
                        ? 'bg-emerald-100/80 text-emerald-800'
                        : 'bg-orange-100/80 text-orange-800'
                    }`}
                  >
                    Vérifié
                  </span>
                </div>

                <div
                  className={`text-3xl sm:text-4xl font-black tracking-tight mb-1 ${
                    isEmerald ? 'text-emerald-700' : 'text-orange-600'
                  }`}
                >
                  <AnimatedNumber value={stat.value} suffix={stat.suffix} />
                </div>

                <h3 className="text-sm font-extrabold text-slate-900 font-sans">
                  {stat.label}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1 font-medium leading-relaxed">
                  {stat.subLabel}
                </p>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
