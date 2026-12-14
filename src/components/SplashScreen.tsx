import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import logoImg from '../assets/images/mboko_jobs_emblem_logo_1788854670367.jpg';
import { ShieldCheck, ChevronRight } from 'lucide-react';

interface SplashScreenProps {
  onFinish: () => void;
  durationSeconds?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ 
  onFinish, 
  durationSeconds = 10 
}) => {
  const [progress, setProgress] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const steps = [
    "Initialisation du portail officiel de l'emploi au Cameroun...",
    "Synchronisation des offres d'emploi et avis de concours...",
    "Vérification des accréditations entreprises et partenaires RH...",
    "Ouverture sécurisée de votre portail emploi Mboko Jobs..."
  ];

  useEffect(() => {
    const totalDurationMs = durationSeconds * 1000;
    const intervalMs = 50;
    const stepIncrement = (intervalMs / totalDurationMs) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + stepIncrement;
        if (next >= 100) {
          clearInterval(timer);
          setTimeout(() => {
            onFinish();
          }, 300);
          return 100;
        }

        if (next < 25) setCurrentStepIndex(0);
        else if (next < 55) setCurrentStepIndex(1);
        else if (next < 80) setCurrentStepIndex(2);
        else setCurrentStepIndex(3);

        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [durationSeconds, onFinish]);

  // SVG Circular progress math
  const radius = 90; // Radius in px
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;
  const secondsElapsed = Math.min(durationSeconds, ((progress / 100) * durationSeconds)).toFixed(1);

  return (
    <AnimatePresence>
      <motion.div
        id="official-splash-screen"
        initial={{ opacity: 1 }}
        exit={{ opacity: 0, scale: 1.01 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#02130b] text-white select-none p-4 sm:p-6 overflow-hidden"
      >
        {/* Ambient Radial Lighting */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />

        {/* Centered Modal Container */}
        <div className="relative z-10 w-full max-w-sm sm:max-w-md mx-auto flex flex-col items-center justify-center text-center">
          
          {/* Main Circular Progress Ring with Official Logo inside */}
          <div className="relative flex items-center justify-center mb-6">
            
            {/* SVG Circular Progress Track & Bar */}
            <svg 
              className="w-52 h-52 sm:w-60 sm:h-60 -rotate-90 transform"
              viewBox="0 0 220 220"
            >
              {/* Background Inactive Ring */}
              <circle
                cx="110"
                cy="110"
                r={radius}
                className="stroke-emerald-950"
                strokeWidth="6"
                fill="transparent"
              />
              {/* Active Animated Progress Ring */}
              <circle
                cx="110"
                cy="110"
                r={radius}
                className="stroke-emerald-400 transition-all duration-75 ease-linear"
                strokeWidth="6"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>

            {/* Inner Circular Logo Emblem */}
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="w-32 h-32 sm:w-38 sm:h-38 rounded-full overflow-hidden border-2 border-emerald-400/80 shadow-[0_0_20px_rgba(16,185,129,0.35)] bg-slate-950 flex items-center justify-center">
                <img 
                  src={logoImg} 
                  alt="Mboko Jobs Logo Officiel" 
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
            </div>
          </div>

          {/* Platform Identity */}
          <div className="space-y-1 mb-4">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center justify-center gap-2">
              <span>MBOKO</span>
              <span className="text-emerald-400">JOBS</span>
            </h1>
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-emerald-200/90 uppercase">
              Portail Emploi & Recrutement au Cameroun
            </p>
          </div>

          {/* Real-time Loading Steps Text */}
          <div className="h-8 flex items-center justify-center px-2 mb-4">
            <motion.p 
              key={currentStepIndex}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.25 }}
              className="text-xs font-medium text-slate-300 line-clamp-1"
            >
              {steps[currentStepIndex]}
            </motion.p>
          </div>

          {/* Numerical Progress Indicator */}
          <div className="flex items-center justify-center gap-3 text-xs font-mono text-emerald-400 font-bold mb-6">
            <div className="px-3 py-1 bg-emerald-950/70 border border-emerald-800/80 rounded-full flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{Math.round(progress)}%</span>
            </div>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">{secondsElapsed}s / {durationSeconds}s</span>
          </div>

          {/* Institutional Compliance Seal */}
          <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 font-medium mb-5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Portail National d'Emploi & Recrutement Cameroun</span>
          </div>

          {/* Instant Skip Button */}
          <button
            onClick={onFinish}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition cursor-pointer"
          >
            <span>Accéder au portail</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Bottom copyright notice */}
          <div className="mt-8 text-center text-[10px] text-slate-500 font-medium tracking-wide">
            © {new Date().getFullYear()} Mboko Jobs • Yaoundé • Douala • mbokojobs.com
          </div>

        </div>
      </motion.div>
    </AnimatePresence>
  );
};
