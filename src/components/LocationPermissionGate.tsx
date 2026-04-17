import { motion } from 'framer-motion';
import { MapPinOff, RefreshCw, Settings } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export default function LocationPermissionGate() {
  const geoPermission = useAppStore((s) => s.geoPermission);

  const isBlocked = geoPermission === 'denied' || geoPermission === 'unsupported';
  if (!isBlocked) return null;

  const isUnsupported = geoPermission === 'unsupported';

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-gray-950/95 backdrop-blur-xl px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 22, stiffness: 200 }}
        className="w-full max-w-sm rounded-[24px] border border-white/[0.06] bg-white/[0.04] p-7 shadow-2xl shadow-black/40 backdrop-blur-2xl"
      >
        <div className="mb-6 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 rounded-2xl bg-red-500/15 blur-xl" />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-400 to-red-600 shadow-lg shadow-red-500/25">
              <MapPinOff className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>

        <h2 className="text-center text-[18px] font-extrabold tracking-tight text-white">
          {isUnsupported ? 'Geolocalización no soportada' : 'Permiso de ubicación necesario'}
        </h2>

        <p className="mt-2.5 text-center text-[13px] font-medium leading-relaxed text-white/30">
          {isUnsupported
            ? 'Tu navegador no soporta geolocalización. Usa un navegador moderno (Chrome, Safari, Firefox o Edge).'
            : 'Aparcamientu necesita acceder a tu ubicación para funcionar. Sin permisos no podemos mostrar tu posición ni sugerirte huecos cercanos.'}
        </p>

        {!isUnsupported && (
          <div className="mt-5 space-y-3 rounded-2xl border border-white/[0.04] bg-white/[0.03] p-4">
            <p className="flex items-center gap-2.5 text-[11px] font-bold text-white/50">
              <Settings className="h-3.5 w-3.5 text-amber-400" />
              Cómo activarlo
            </p>
            <ol className="list-decimal space-y-2 pl-5 text-[11px] font-medium text-white/25 leading-relaxed">
              <li>Toca el icono de candado junto a la URL.</li>
              <li>Abre los permisos del sitio.</li>
              <li>Cambia "Ubicación" a "Permitir".</li>
              <li>Recarga esta página.</li>
            </ol>
          </div>
        )}

        <button
          onClick={() => window.location.reload()}
          className="group mt-6 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-red-500 to-red-600 py-4 text-[14px] font-bold text-white shadow-lg shadow-red-600/25 transition-all duration-200 active:scale-[0.98]"
        >
          <RefreshCw className="h-4 w-4 transition-transform duration-200 group-active:rotate-90" />
          Recargar y reintentar
        </button>

        <p className="mt-3.5 text-center text-[10px] font-medium text-white/10">
          Esta pantalla permanecerá visible hasta que la app pueda acceder a tu ubicación.
        </p>
      </motion.div>
    </div>
  );
}
