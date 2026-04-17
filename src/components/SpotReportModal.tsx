import { useState, useRef, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Camera, Upload, Hand, Crosshair } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppStore } from '../store/useAppStore';
import { useAuthStore } from '../store/useAuthStore';
import { reportFreeSpot } from '../services/parking';
import { uploadSpotPhoto } from '../services/storage';
import { reverseGeocode } from '../services/geocoding';

const backdrop = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
} as const;

const panel = {
  hidden: { y: '100%' },
  visible: { y: 0, transition: { type: 'spring' as const, damping: 30, stiffness: 320 } },
  exit: { y: '100%', transition: { type: 'spring' as const, damping: 30, stiffness: 320 } },
} as const;

export default function SpotReportModal() {
  const isOpen = useAppStore((s) => s.isReportModalOpen);
  const closeReportModal = useAppStore((s) => s.closeReportModal);
  const reportModalCoords = useAppStore((s) => s.reportModalCoords);
  const addFreeSpot = useAppStore((s) => s.addFreeSpot);
  const userLocation = useAppStore((s) => s.userLocation);
  const user = useAuthStore((s) => s.user);

  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const coords = useMemo(() => {
    if (reportModalCoords) return reportModalCoords;
    if (userLocation) return { lat: userLocation.lat, lng: userLocation.lng };
    return null;
  }, [reportModalCoords, userLocation]);

  const isTapped = reportModalCoords !== null;

  // Reverse geocode the coordinates
  useEffect(() => {
    if (!coords) { setAddress(null); return; }
    setAddress(null);
    reverseGeocode(coords.lat, coords.lng).then(setAddress);
  }, [coords]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Solo se permiten imágenes');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('La imagen no puede superar 5 MB');
      return;
    }

    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    if (preview) URL.revokeObjectURL(preview);
    setPhoto(null);
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    handleRemovePhoto();
    closeReportModal();
  };

  const handleSubmit = async () => {
    if (!user || !coords) {
      toast.error('Esperando ubicación...');
      return;
    }

    setIsSubmitting(true);
    try {
      let photoUrl: string | null = null;

      if (photo) {
        photoUrl = await uploadSpotPhoto(user.id, photo);
        toast.success('Foto subida correctamente');
      }

      const spot = await reportFreeSpot(
        user.id,
        coords.lat,
        coords.lng,
        photoUrl,
        user.displayName,
        user.reputation,
      );

      addFreeSpot(spot);
      toast.success('¡Hueco publicado!');
      handleClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al reportar');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={backdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/60 backdrop-blur-sm"
          onClick={handleClose}
        >
          <motion.div
            variants={panel}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-[28px] border-t border-white/[0.06] bg-gray-900/95 px-6 pb-8 pt-4 shadow-[0_-12px_40px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
          >
            {/* Handle */}
            <div className="mx-auto mb-5 h-[5px] w-12 rounded-full bg-white/[0.08]" />

            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-[18px] font-extrabold tracking-tight text-white">Publicar hueco libre</h2>
              <button
                onClick={handleClose}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.04] bg-white/[0.03] text-white/30 transition-all duration-200 active:bg-white/[0.08] active:text-white/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Photo section */}
            <div className="mb-5">
              <p className="mb-2.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">
                Foto (opcional)
              </p>

              {preview ? (
                <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/[0.04]">
                  <img
                    src={preview}
                    alt="Preview del hueco"
                    className="h-44 w-full object-cover"
                  />
                  <button
                    onClick={handleRemovePhoto}
                    className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/60 text-white backdrop-blur-sm transition-transform active:scale-90"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="group flex h-32 w-full flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-white/[0.06] text-white/35 transition-all duration-200 active:border-emerald-500/40 active:text-emerald-400"
                >
                  <Camera className="h-7 w-7 transition-transform duration-200 group-active:scale-110" />
                  <span className="text-[13px] font-semibold">Tomar foto o elegir imagen</span>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* Location preview */}
            <div className="mb-6 rounded-2xl border border-white/[0.04] bg-white/[0.03] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                {isTapped ? (
                  <Hand className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Crosshair className="h-4 w-4 text-blue-400" />
                )}
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">
                  {isTapped ? 'Ubicación seleccionada' : 'Tu ubicación GPS'}
                </p>
              </div>
              <p className="mt-1.5 text-[14px] font-semibold text-white">
                {address ?? (coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : 'Obteniendo GPS...')}
              </p>
              {!isTapped && (
                <p className="mt-2 text-[10px] font-medium text-white/35">
                  Mantén pulsado un punto del mapa para reportar otro lugar
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !coords}
              className="group flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-4 text-[15px] font-bold text-white shadow-lg shadow-emerald-600/25 transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <>
                  <Upload className="h-[18px] w-[18px] transition-transform duration-200 group-active:scale-110" />
                  Publicar hueco
                </>
              )}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
