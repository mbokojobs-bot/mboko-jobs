import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PhoneCall, X, ChevronUp, CheckCircle2, User, LogIn } from 'lucide-react';

interface FloatingContactWidgetProps {
  onOpenAuth?: () => void;
}

export const FloatingContactWidget: React.FC<FloatingContactWidgetProps> = ({ onOpenAuth }) => {
  const [isOpen, setIsOpen] = useState(false);
  const phoneNumber = '+1 (289) 630 1143';
  const cleanPhone = '12896301143';

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex flex-col items-end pointer-events-auto">
      
      {/* Expanded Menu Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mb-3 w-80 bg-white/95 backdrop-blur-2xl border border-emerald-500/30 rounded-3xl shadow-2xl shadow-emerald-500/15 overflow-hidden p-5 text-slate-900 ring-1 ring-emerald-500/20"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2.5">
                {/* WhatsApp Icon badge */}
                <div className="w-9 h-9 rounded-full bg-[#25D366] flex items-center justify-center text-white shadow-md shadow-[#25D366]/30">
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                  </svg>
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Support WhatsApp Official</h4>
                  <p className="text-[10px] text-emerald-600 font-extrabold">En ligne 7j/7 • Réponse instantanée</p>
                </div>
              </div>
              <motion.button 
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <p className="text-xs text-slate-600 mb-4 leading-relaxed font-medium">
              Besoin d'assistance pour le dépôt de votre CV, un concours ou la création d'un mini-site d'entreprise ?
            </p>

            <div className="space-y-2.5">
              {/* Main WhatsApp Direct CTA */}
              <motion.a
                whileTap={{ scale: 0.95 }}
                whileHover={{ scale: 1.02 }}
                href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent("Bonjour Mboko Jobs ! J'ai une question concernant vos services d'emploi et de recrutement.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 min-h-[48px] bg-[#25D366] hover:bg-[#20bd5a] text-white font-extrabold rounded-2xl text-xs flex items-center justify-between shadow-lg shadow-[#25D366]/25 transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                  </svg>
                  <span className="font-extrabold text-sm">Discuter sur WhatsApp</span>
                </div>
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded text-white font-mono">
                  WhatsApp
                </span>
              </motion.a>

              <motion.a
                whileTap={{ scale: 0.95 }}
                whileHover={{ scale: 1.01 }}
                href={`tel:+${cleanPhone}`}
                className="w-full py-3 px-3.5 min-h-[48px] bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs flex items-center justify-between transition font-bold"
              >
                <div className="flex items-center gap-2.5">
                  <PhoneCall className="w-4 h-4 text-emerald-600" />
                  <span>Appel Standard Direct</span>
                </div>
                <span className="text-[10px] text-slate-600 font-mono">{phoneNumber}</span>
              </motion.a>

              {onOpenAuth && (
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  whileHover={{ scale: 1.01 }}
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenAuth();
                  }}
                  className="w-full py-3 px-3.5 min-h-[48px] bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 rounded-xl text-xs flex items-center justify-between transition font-extrabold cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <LogIn className="w-4 h-4 text-orange-500" />
                    <span>Espace Login / Inscription</span>
                  </div>
                  <span className="text-[10px] bg-orange-200/80 text-orange-900 px-2 py-0.5 rounded font-mono">
                    Compte
                  </span>
                </motion.button>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 text-[10px] text-slate-500 flex items-center gap-1.5 justify-center font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Mboko Jobs • Emploi & Recrutement Cameroun</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Authentic Green WhatsApp Floating Button */}
      <motion.button
        whileTap={{ scale: 0.92 }}
        whileHover={{ scale: 1.06 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2.5 px-4 py-3 min-h-[52px] rounded-full font-bold shadow-2xl transition-all duration-300 cursor-pointer ${
          isOpen 
            ? 'bg-slate-900 text-white border border-slate-700' 
            : 'bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-[#25D366]/40 ring-4 ring-[#25D366]/20'
        }`}
        aria-label="Contact WhatsApp Officiel Mboko Jobs"
      >
        <div className="relative flex items-center justify-center">
          <svg className="w-6 h-6 fill-current text-white" viewBox="0 0 24 24">
            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
          </svg>
          <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-100"></span>
          </span>
        </div>
        <span className="text-xs font-black tracking-wide hidden sm:inline">
          {isOpen ? 'Fermer' : 'WhatsApp Support'}
        </span>
        {isOpen ? <X className="w-4 h-4" /> : <ChevronUp className="w-4 h-4 animate-bounce" />}
      </motion.button>

    </div>
  );
};
