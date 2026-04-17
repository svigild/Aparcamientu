import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

const dropdown = {
  hidden: { opacity: 0, scale: 0.92, y: -6 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring' as const, damping: 22, stiffness: 340 } },
  exit: { opacity: 0, scale: 0.92, y: -6, transition: { duration: 0.15 } },
} as const;

export default function MapFilters() {
  const [open, setOpen] = useState(false);
  const showFreeSpots = useAppStore((s) => s.showFreeSpots);
  const toggleFreeSpots = useAppStore((s) => s.toggleFreeSpots);

  return (
    <div className="fixed top-4 left-4 z-[999]">
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2, type: 'spring' as const, damping: 18, stiffness: 200 }}
        onClick={() => setOpen(!open)}
        className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.06] bg-gray-900/80 text-white/60 shadow-xl shadow-black/30 backdrop-blur-xl transition-all duration-200 active:scale-90 active:bg-white/[0.08] active:text-white"
        aria-label="Filtros del mapa"
      >
        {open ? <X className="h-5 w-5" /> : <Layers className="h-5 w-5" />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            variants={dropdown}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute top-14 left-0 w-56 rounded-[18px] border border-white/[0.06] bg-gray-900/95 p-3.5 shadow-2xl shadow-black/40 backdrop-blur-2xl"
          >
            <p className="mb-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">
              Capas del mapa
            </p>

            <button
              onClick={toggleFreeSpots}
              className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-all duration-150 active:bg-white/[0.04]"
            >
              <div
                className={`h-3 w-3 rounded-full transition-all duration-200 ${
                  showFreeSpots
                    ? 'bg-emerald-500 shadow-md shadow-emerald-500/40'
                    : 'bg-gray-700'
                }`}
              />
              <span
                className={`text-[13px] font-semibold transition-colors duration-200 ${
                  showFreeSpots ? 'text-white' : 'text-white/45'
                }`}
              >
                Huecos libres
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
