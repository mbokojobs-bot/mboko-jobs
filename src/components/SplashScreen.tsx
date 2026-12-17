import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { APP_IMAGES, handleImageFallback, preloadCriticalImages } from '../lib/images';

interface SplashScreenProps {
  onFinish: () => void;
  durationSeconds?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  durationSeconds = 1.5,
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    preloadCriticalImages();
    const totalDurationMs = durationSeconds * 1000;
    const intervalMs = 35;
    const stepIncrement = (intervalMs / totalDurationMs) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + stepIncrement;
        if (next >= 100) {
          clearInterval(timer);
          setTimeout(() => {
            onFinish();
          }, 160);
          return 100;
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [durationSeconds, onFinish]);

  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <AnimatePresence>
      <motion.div
        id="official-splash-screen"
        initial={{ opacity: 1 }}
        exit={{ opacity: 0, scale: 1.02 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#02130b] select-none overflow-hidden"
        aria-label="Chargement Mboko Jobs"
      >
        {/* Subtle Ambient Emerald Halo */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-emerald-500/12 rounded-full blur-[90px] pointer-events-none" />

        {/* Pure Centered Circular Logo & Progress Loader */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex items-center justify-center"
        >
          <svg
            className="w-48 h-48 sm:w-56 sm:h-56 -rotate-90 transform"
            viewBox="0 0 220 220"
            aria-hidden="true"
          >
            <circle
              cx="110"
              cy="110"
              r={radius}
              className="stroke-emerald-950/90"
              strokeWidth="5"
              fill="transparent"
            />
            <circle
              cx="110"
              cy="110"
              r={radius}
              className="stroke-emerald-400 transition-all duration-75 ease-linear"
              strokeWidth="5"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
            />
          </svg>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full overflow-hidden border-2 border-emerald-400/75 shadow-[0_0_24px_rgba(16,185,129,0.35)] bg-slate-950 flex items-center justify-center">
              <img
                src={APP_IMAGES.emblemLogo}
                alt="Mboko Jobs"
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                onError={(e) => handleImageFallback(e, APP_IMAGES.emblemLogo)}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
