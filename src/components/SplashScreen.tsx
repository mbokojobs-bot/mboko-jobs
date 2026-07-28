import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import logoImg from '../assets/images/mboko_jobs_logo_1785221201633.jpg';

interface SplashScreenProps {
  onFinish?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState("Initialisation de la plateforme...");
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const textSteps = [
      { p: 25, text: "Chargement des annonces & concours 2026..." },
      { p: 55, text: "Connexion aux PME & Recruteurs du Cameroun..." },
      { p: 85, text: "Optimisation de l'espace Candidat..." },
      { p: 100, text: "Bienvenue sur Mboko Jobs !" },
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setIsVisible(false);
            if (onFinish) onFinish();
          }, 400);
          return 100;
        }

        const nextP = prev + Math.floor(Math.random() * 12) + 6;
        if (currentStep < textSteps.length && nextP >= textSteps[currentStep].p) {
          setLoadingText(textSteps[currentStep].text);
          currentStep++;
        }
        return Math.min(nextP, 100);
      });
    }, 120);

    return () => clearInterval(interval);
  }, [onFinish]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center p-6 select-none overflow-hidden"
        >
          {/* Ambient Lighting & Glow Orbs */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-emerald-500/20 via-orange-500/15 to-amber-500/10 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />

          {/* Centered Launch Card */}
          <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full space-y-6">
            
            {/* Logo Image Glowing Ring */}
            <motion.div
              initial={{ scale: 0.7, opacity: 0, rotate: -10 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              <div className="absolute -inset-3 rounded-3xl bg-gradient-to-r from-orange-500 via-emerald-400 to-amber-500 opacity-75 blur-md animate-pulse" />
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl overflow-hidden p-1 bg-slate-900 border border-slate-700/80 shadow-2xl flex items-center justify-center">
                <img
                  src={logoImg}
                  alt="Mboko Jobs Logo"
                  className="w-full h-full object-cover rounded-[22px]"
                />
              </div>
            </motion.div>

            {/* Title Just Below Logo */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="space-y-1.5"
            >
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white font-sans">
                MBOKO <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-emerald-400">JOBS</span>
              </h1>
              <p className="text-[11px] font-black uppercase tracking-[0.25em] text-emerald-400">
                Plateforme RH & Emploi Cameroun
              </p>
            </motion.div>

            {/* Progress Bar & Percentage */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="w-full space-y-3 pt-2"
            >
              <div className="w-full h-2 bg-slate-900 border border-slate-800 rounded-full overflow-hidden p-0.5 shadow-inner">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-500 shadow-lg shadow-orange-500/50"
                  style={{ width: `${progress}%` }}
                  transition={{ ease: "easeOut" }}
                />
              </div>

              <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1">
                <span className="text-[11px] font-medium text-slate-300 animate-pulse">
                  {loadingText}
                </span>
                <span className="text-orange-400 font-mono font-black">{progress}%</span>
              </div>
            </motion.div>

          </div>

          {/* Bottom Copyright Tag */}
          <div className="absolute bottom-6 text-[10px] font-bold text-slate-400 tracking-wider uppercase">
            © 2026 Mboko Jobs • Yaoundé & Douala
          </div>

        </motion.div>
      )}
    </AnimatePresence>
  );
};
