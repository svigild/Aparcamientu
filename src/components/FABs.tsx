import { motion, AnimatePresence } from 'framer-motion';
import { ParkingCircle, MapPinPlus, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppStore } from '../store/useAppStore';
import { useAuthStore } from '../store/useAuthStore';

interface FABsProps {
  onRecenter: () => void;
}

export default function FABs({ onRecenter }: FABsProps) {
  const userLocation = useAppStore((s) => s.userLocation);
  const parkedCar = useAppStore((s) => s.parkedCar);
  const parkCar = useAppStore((s) => s.parkCar);
  const openReportModal = useAppStore((s) => s.openReportModal);
  const user = useAuthStore((s) => s.user);
  const setScreen = useAuthStore((s) => s.setScreen);

  const handlePark = async () => {
    if (!userLocation) {
      toast.error('Esperando señal GPS...');
      return;
    }
    if (!user) return;
    try {
      await parkCar(user.id, userLocation.lat, userLocation.lng);
      toast.success('Coche aparcado');
    } catch {
      toast.error('Error al guardar posición');
    }
  };

  const handleReportFreeSpot = () => {
    if (!userLocation) {
      toast.error('Esperando señal GPS...');
      return;
    }
    if (!user) return;
    openReportModal(null);
  };

  return (
    <>
      {/* Profile button — top right */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2, type: 'spring' as const, damping: 18, stiffness: 200 }}
        onClick={() => setScreen('profile')}
        className="fixed top-4 right-4 z-[999] flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.06] bg-gray-900/80 text-white/60 shadow-xl shadow-black/30 backdrop-blur-xl transition-all duration-200 active:scale-90 active:bg-white/[0.08] active:text-white"
        aria-label="Mi perfil"
      >
        <User className="h-5 w-5" />
      </motion.button>

      {/* Right-side FABs */}
      <div className="fixed bottom-6 right-4 z-[999] flex flex-col items-end gap-3">
        {/* Recenter */}
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, type: 'spring' as const, damping: 18, stiffness: 200 }}
          onClick={onRecenter}
          className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.06] bg-gray-900/80 text-white/60 shadow-xl shadow-black/30 backdrop-blur-xl transition-all duration-200 active:scale-90 active:bg-white/[0.08] active:text-white"
          aria-label="Recentrar mapa"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v4" />
            <path d="M12 18v4" />
            <path d="M2 12h4" />
            <path d="M18 12h4" />
          </svg>
        </motion.button>

        {/* Report free spot */}
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, type: 'spring' as const, damping: 18, stiffness: 200 }}
          whileTap={{ scale: 0.88 }}
          onClick={handleReportFreeSpot}
          className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-xl shadow-emerald-600/30 transition-colors"
          aria-label="Avisar hueco libre"
        >
          <div className="absolute inset-0 rounded-2xl bg-emerald-400/20 blur-lg" />
          <MapPinPlus className="relative h-6 w-6" />
        </motion.button>

        {/* Park here — only when no car parked */}
        <AnimatePresence>
          {!parkedCar && (
            <motion.button
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: 'spring' as const, damping: 15, stiffness: 250 }}
              whileTap={{ scale: 0.88 }}
              onClick={handlePark}
              className="relative flex h-[76px] w-[76px] items-center justify-center rounded-[22px] bg-gradient-to-br from-blue-400 to-blue-600 text-white shadow-2xl shadow-blue-600/35 transition-colors"
              aria-label="Aparcar aquí"
            >
              <div className="absolute inset-0 rounded-[22px] bg-blue-400/20 blur-xl" />
              <div className="relative flex flex-col items-center gap-0.5">
                <ParkingCircle className="h-7 w-7" />
                <span className="text-[9px] font-extrabold leading-none tracking-[0.08em]">APARCAR</span>
              </div>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
