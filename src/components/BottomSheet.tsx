import { motion, AnimatePresence } from 'framer-motion';
import { Navigation, Car, Sparkles, Footprints } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppStore } from '../store/useAppStore';
import { useAuthStore } from '../store/useAuthStore';
import { reportFreeSpot } from '../services/parking';
import { haversineDistance, formatDistance, formatWalkingTime } from '../utils/geo';

const sheet = {
  hidden: { y: '100%' },
  visible: { y: 0, transition: { type: 'spring' as const, damping: 30, stiffness: 320 } },
  exit: { y: '100%', transition: { type: 'spring' as const, damping: 30, stiffness: 320 } },
} as const;

export default function BottomSheet() {
  const userLocation = useAppStore((s) => s.userLocation);
  const parkedCar = useAppStore((s) => s.parkedCar);
  const clearParkedCar = useAppStore((s) => s.clearParkedCar);
  const addFreeSpot = useAppStore((s) => s.addFreeSpot);
  const user = useAuthStore((s) => s.user);

  const distance =
    userLocation && parkedCar
      ? haversineDistance(
          userLocation.lat,
          userLocation.lng,
          parkedCar.lat,
          parkedCar.lng,
        )
      : null;

  const openInGoogleMaps = () => {
    if (!parkedCar) return;
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${parkedCar.lat},${parkedCar.lng}&travelmode=walking`,
      '_blank',
    );
  };

  const handleClearCar = async () => {
    if (!user || !parkedCar) return;

    // Save coordinates before clearing
    const { lat, lng } = parkedCar;

    try {
      await clearParkedCar(user.id);

      // Auto-create a free spot at the old parking location
      try {
        const spot = await reportFreeSpot(
          user.id,
          lat,
          lng,
          null,
          user.displayName,
          user.reputation,
        );
        addFreeSpot(spot);
        toast.success('Coche recogido · Hueco publicado automáticamente', { icon: '🅿️' });
      } catch {
        // Car was cleared successfully even if spot creation failed
        toast.success('Coche recogido');
      }
    } catch {
      toast.error('Error al eliminar posición');
    }
  };

  return (
    <AnimatePresence>
      {parkedCar && (
        <motion.div
          variants={sheet}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed bottom-0 left-0 right-0 z-[1000]"
        >
          <div className="mx-auto max-w-lg">
            {/* Subtle top glow */}
            <div className="pointer-events-none mx-auto h-px w-3/4 bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />

            <div className="rounded-t-[28px] border-t border-white/[0.06] bg-gray-900/95 px-6 pb-8 pt-4 shadow-[0_-12px_40px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
              {/* Handle */}
              <div className="mx-auto mb-5 h-[5px] w-12 rounded-full bg-white/[0.08]" />

              {/* Distance + Walking time card */}
              <div className="mb-5 flex items-center gap-4 rounded-2xl border border-white/[0.04] bg-white/[0.03] p-4">
                <div className="relative">
                  <div className="absolute inset-0 rounded-2xl bg-amber-500/20 blur-lg" />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 shadow-lg shadow-amber-500/25">
                    <Car className="h-5 w-5 text-white" />
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45">Tu coche está a</p>
                  <div className="flex items-baseline gap-2.5">
                    <p className="text-[28px] font-extrabold leading-tight tracking-tight text-white">
                      {distance !== null ? formatDistance(distance) : '...'}
                    </p>
                    {distance !== null && (
                      <div className="flex items-center gap-1.5 rounded-lg bg-blue-500/10 px-2.5 py-1">
                        <Footprints className="h-3 w-3 text-blue-300" />
                        <span className="text-[12px] font-bold text-blue-300">
                          {formatWalkingTime(distance)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3">
                <button
                  onClick={openInGoogleMaps}
                  className="group flex flex-1 items-center justify-center gap-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.04] px-4 py-4 text-[14px] font-bold text-white backdrop-blur-sm transition-all duration-200 active:scale-[0.97] active:bg-white/[0.08]"
                >
                  <Navigation className="h-[18px] w-[18px] text-blue-400 transition-transform duration-200 group-active:scale-110" />
                  Google Maps
                </button>

                <button
                  onClick={handleClearCar}
                  className="group flex flex-1 items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-4 text-[14px] font-bold text-white shadow-lg shadow-emerald-600/25 transition-all duration-200 active:scale-[0.97]"
                >
                  <Sparkles className="h-[18px] w-[18px] transition-transform duration-200 group-active:scale-110" />
                  Ya lo recogí
                </button>
              </div>

              {/* Hint */}
              <p className="mt-3 text-center text-[10px] font-medium text-white/35">
                Al recoger tu coche, se publicará un hueco libre automáticamente
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
