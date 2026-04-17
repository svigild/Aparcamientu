import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Navigation,
  Clock,
  MapPin,
  Star,
  Flag,
  Trash2,
  Shield,
  Car,
  CheckCircle2,
  Camera,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppStore } from '../store/useAppStore';
import { useAuthStore } from '../store/useAuthStore';
import { reportSpot, claimFreeSpot, adminDeleteSpot } from '../services/parking';
import { adjustReputation } from '../services/auth';
import { reverseGeocode } from '../services/geocoding';
import type { SpotReport } from '../types';

// ── Age helpers ──────────────────────────────────────────

function timeAgo(timestamp: number): string {
  const minutes = Math.round((Date.now() - timestamp) / 60_000);
  if (minutes < 1) return 'Ahora mismo';
  if (minutes === 1) return 'Hace 1 min';
  return `Hace ${minutes} min`;
}

type Freshness = 'fresh' | 'warm' | 'stale';

function getFreshness(timestamp: number): Freshness {
  const minutes = (Date.now() - timestamp) / 60_000;
  if (minutes <= 5) return 'fresh';
  if (minutes <= 10) return 'warm';
  return 'stale';
}

const freshnessConfig = {
  fresh: {
    iconBg: 'bg-gradient-to-br from-emerald-400 to-emerald-600',
    iconGlow: 'bg-emerald-500/20',
    iconShadow: 'shadow-emerald-500/25',
    timeBg: 'bg-emerald-500/10',
    timeText: 'text-emerald-400',
    timeDot: 'bg-emerald-400',
    label: 'Reciente',
  },
  warm: {
    iconBg: 'bg-gradient-to-br from-amber-400 to-amber-600',
    iconGlow: 'bg-amber-500/20',
    iconShadow: 'shadow-amber-500/25',
    timeBg: 'bg-amber-500/10',
    timeText: 'text-amber-400',
    timeDot: 'bg-amber-400',
    label: 'Hace un rato',
  },
  stale: {
    iconBg: 'bg-gradient-to-br from-orange-400 to-orange-600',
    iconGlow: 'bg-orange-500/20',
    iconShadow: 'shadow-orange-500/25',
    timeBg: 'bg-orange-500/10',
    timeText: 'text-orange-400',
    timeDot: 'bg-orange-400',
    label: 'Podría estar ocupado',
  },
} as const;

// ── Sub-components ───────────────────────────────────────

function ReputationStars({ value }: { value: number }) {
  const stars = Math.max(0, Math.min(5, Math.round(value / 20)));
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${i < stars ? 'fill-amber-400 text-amber-400' : 'text-white/[0.06]'}`}
        />
      ))}
      <span className="ml-1.5 text-[10px] font-bold text-white/40">{value} pts</span>
    </div>
  );
}

/** Chip tag component */
function Chip({ label, color = 'default' }: { label: string; color?: 'emerald' | 'amber' | 'orange' | 'blue' | 'default' }) {
  const colorMap = {
    emerald: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/15',
    amber: 'bg-amber-500/10 text-amber-400 ring-amber-500/15',
    orange: 'bg-orange-500/10 text-orange-400 ring-orange-500/15',
    blue: 'bg-blue-500/10 text-blue-400 ring-blue-500/15',
    default: 'bg-white/[0.04] text-white/50 ring-white/[0.06]',
  };

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${colorMap[color]}`}>
      {label}
    </span>
  );
}

const REPORT_REASONS: { value: SpotReport['reason']; label: string }[] = [
  { value: 'unavailable', label: 'No disponible' },
  { value: 'wrong_location', label: 'Ubicación incorrecta' },
  { value: 'spam', label: 'Spam o falso' },
];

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

// ── Main component ───────────────────────────────────────

export default function SpotDetailSheet() {
  const selectedSpot = useAppStore((s) => s.selectedSpot);
  const selectSpot = useAppStore((s) => s.selectSpot);
  const removeSpot = useAppStore((s) => s.removeSpot);
  const parkCar = useAppStore((s) => s.parkCar);
  const user = useAuthStore((s) => s.user);

  const [showReportMenu, setShowReportMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const [address, setAddress] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedSpot) {
      setAddress(null);
      return;
    }
    setAddress(null);
    reverseGeocode(selectedSpot.lat, selectedSpot.lng).then(setAddress);
  }, [selectedSpot]);

  const freshness = useMemo(
    () => (selectedSpot ? getFreshness(selectedSpot.timestamp) : 'fresh'),
    [selectedSpot],
  );
  const theme = freshnessConfig[freshness];

  // Build contextual chips from available data
  const chips = useMemo(() => {
    if (!selectedSpot) return [];
    const result: { label: string; color: 'emerald' | 'amber' | 'orange' | 'blue' | 'default' }[] = [];

    // Photo chip
    if (selectedSpot.photoUrl) result.push({ label: '📷 Con foto', color: 'blue' });

    // Report chip
    if (selectedSpot.reportCount > 0) result.push({ label: `⚠️ ${selectedSpot.reportCount} reporte${selectedSpot.reportCount !== 1 ? 's' : ''}`, color: 'orange' });

    return result;
  }, [selectedSpot, freshness]);

  const handleClose = () => {
    setShowReportMenu(false);
    selectSpot(null);
  };

  const handleNavigate = () => {
    if (!selectedSpot) return;
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${selectedSpot.lat},${selectedSpot.lng}&travelmode=driving`,
      '_blank',
    );
  };

  const handleSelfPark = async () => {
    if (!selectedSpot || !user) return;
    setBusy(true);
    try {
      await claimFreeSpot(selectedSpot.id);
      await parkCar(user.id, selectedSpot.lat, selectedSpot.lng);
      await adjustReputation(selectedSpot.userId, 10);
      removeSpot(selectedSpot.id);
      toast.success('¡Aparcado aquí! +10 rep al publicador');
    } catch {
      toast.error('Error al aparcar');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimByOther = async () => {
    if (!selectedSpot) return;
    setBusy(true);
    try {
      await claimFreeSpot(selectedSpot.id);
      await adjustReputation(selectedSpot.userId, 5);
      removeSpot(selectedSpot.id);
      toast.success('Marcado como ocupado · +5 rep');
    } catch {
      toast.error('Error al actualizar');
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async (reason: SpotReport['reason']) => {
    if (!selectedSpot || !user) return;
    setBusy(true);
    try {
      await reportSpot(selectedSpot.id, user.id, reason);
      await adjustReputation(selectedSpot.userId, -5);
      toast.success('Reporte enviado · -5 rep');
      setShowReportMenu(false);
      handleClose();
    } catch {
      toast.error('Error al reportar');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminDelete = async () => {
    if (!selectedSpot) return;
    setBusy(true);
    try {
      await adminDeleteSpot(selectedSpot.id);
      removeSpot(selectedSpot.id);
      toast.success('Hueco eliminado');
    } catch {
      toast.error('Error al eliminar');
    } finally {
      setBusy(false);
    }
  };

  const isModerator = user?.role === 'moderator';
  const isOwner = user && selectedSpot && user.id === selectedSpot.userId;

  return (
    <AnimatePresence>
      {selectedSpot && (
        <motion.div
          variants={backdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[1100] flex items-end justify-center bg-black/60 backdrop-blur-sm"
          onClick={handleClose}
        >
          <motion.div
            variants={panel}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-[28px] border-t border-white/[0.06] bg-gray-900/95 px-6 pb-8 pt-4 shadow-[0_-12px_40px_rgba(0,0,0,0.5)] backdrop-blur-2xl max-h-[90dvh] overflow-y-auto"
          >
            {/* Handle */}
            <div className="mx-auto mb-4 h-[5px] w-12 rounded-full bg-white/[0.08]" />

            {/* Header — icon color adapts to freshness */}
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3.5">
                <div className="relative">
                  <div className={`absolute inset-0 rounded-2xl ${theme.iconGlow} blur-lg`} />
                  <div className={`relative flex h-11 w-11 items-center justify-center rounded-2xl ${theme.iconBg} shadow-lg ${theme.iconShadow}`}>
                    <MapPin className="h-5 w-5 text-white" />
                  </div>
                </div>
                <div>
                  <p className="text-[16px] font-extrabold tracking-tight text-white">Hueco libre</p>
                  {/* Time badge with pulsing dot */}
                  <div className={`mt-1 inline-flex items-center gap-1.5 rounded-full ${theme.timeBg} px-2.5 py-0.5`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${theme.timeDot} ${freshness === 'fresh' ? 'animate-pulse' : ''}`} />
                    <Clock className={`h-3 w-3 ${theme.timeText}`} />
                    <span className={`text-[11px] font-bold ${theme.timeText}`}>
                      {timeAgo(selectedSpot.timestamp)}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.04] bg-white/[0.03] text-white/40 transition-all duration-200 active:bg-white/[0.08] active:text-white/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Stale warning banner */}
            {freshness === 'stale' && (
              <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-orange-500/15 bg-orange-500/[0.06] px-4 py-3">
                <AlertTriangle className="h-4 w-4 shrink-0 text-orange-400" />
                <p className="text-[12px] font-semibold text-gray-100">
                  Este hueco lleva más de 10 min publicado y podría estar ya ocupado.
                </p>
              </div>
            )}

            {/* Chips row */}
            {chips.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <Chip key={chip.label} label={chip.label} color={chip.color} />
                ))}
              </div>
            )}

            {/* Publisher */}
            <div className="mb-4 rounded-2xl border border-white/[0.04] bg-white/[0.03] px-4 py-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">Publicado por</p>
                  <p className="mt-0.5 text-[14px] font-bold text-white">{selectedSpot.reporterName}</p>
                </div>
                <ReputationStars value={selectedSpot.reporterReputation} />
              </div>
            </div>

            {/* Photo — only shown when available */}
            {selectedSpot.photoUrl && (
              <div className="mb-4 overflow-hidden rounded-2xl ring-1 ring-white/[0.04]">
                <img
                  src={selectedSpot.photoUrl}
                  alt="Foto del hueco de aparcamiento"
                  loading="lazy"
                  className="h-52 w-full object-cover"
                />
              </div>
            )}

            {/* Address */}
            <div className="mb-6 rounded-2xl border border-white/[0.04] bg-white/[0.03] px-4 py-3.5">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">Ubicación</p>
              <p className="mt-0.5 text-[13px] font-medium text-white/60 truncate">
                {address ?? `${selectedSpot.lat.toFixed(5)}, ${selectedSpot.lng.toFixed(5)}`}
              </p>
            </div>

            {/* Actions */}
            <div className="space-y-3">
              {/* Primary: navigate */}
              <button
                onClick={handleNavigate}
                className="group flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 px-4 py-4 text-[15px] font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-200 active:scale-[0.98]"
              >
                <Navigation className="h-5 w-5 transition-transform duration-200 group-active:scale-110" />
                Cómo llegar
              </button>

              {/* Secondary: horizontal split */}
              <div className="flex gap-3">
                <button
                  onClick={handleSelfPark}
                  disabled={busy}
                  className="group flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-3 py-3.5 text-[13px] font-bold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100"
                >
                  <Car className="h-4 w-4 transition-transform duration-200 group-active:scale-110" />
                  Aparcar aquí
                </button>
                <button
                  onClick={handleClaimByOther}
                  disabled={busy}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.04] px-3 py-3.5 text-[13px] font-bold text-white/60 transition-all duration-200 active:scale-[0.98] active:bg-white/[0.08] disabled:opacity-50 disabled:active:scale-100"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Ya está ocupado
                </button>
              </div>

              {/* Report */}
              {!isOwner && (
                <button
                  onClick={() => setShowReportMenu((v) => !v)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.04] bg-white/[0.02] px-4 py-3.5 text-[13px] font-semibold text-white/40 transition-all duration-200 active:bg-white/[0.06] active:text-white/50"
                >
                  <Flag className="h-4 w-4" />
                  Reportar este hueco
                </button>
              )}

              <AnimatePresence>
                {showReportMenu && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden rounded-2xl border border-white/[0.04] bg-white/[0.03]"
                  >
                    {REPORT_REASONS.map((r) => (
                      <button
                        key={r.value}
                        onClick={() => handleReport(r.value)}
                        disabled={busy}
                        className="block w-full px-4 py-3.5 text-left text-[13px] font-medium text-white/50 transition-all duration-150 active:bg-white/[0.06] active:text-white/70 disabled:opacity-50 border-b border-white/[0.03] last:border-0"
                      >
                        {r.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {isModerator && (
                <button
                  onClick={handleAdminDelete}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/10 bg-red-500/[0.04] px-4 py-3.5 text-[13px] font-bold text-red-400/80 transition-all duration-200 active:bg-red-500/10 disabled:opacity-50"
                >
                  <Shield className="h-4 w-4" />
                  <Trash2 className="h-4 w-4" />
                  Eliminar (moderador)
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
