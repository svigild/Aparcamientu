import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';

export default function SplashScreen() {
  return (
    <div className="relative flex h-[100dvh] w-screen flex-col items-center justify-center overflow-hidden bg-gray-950">
      {/* Background ambient glows */}
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-blue-600/8 blur-[140px]" />
      <div className="pointer-events-none absolute bottom-1/4 left-1/3 h-[300px] w-[300px] rounded-full bg-emerald-600/5 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 140, delay: 0.1 }}
        className="flex flex-col items-center"
      >
        {/* Logo with glow */}
        <div className="relative mb-7">
          <div className="absolute -inset-4 rounded-[30px] bg-blue-500/20 blur-2xl" />
          <motion.div
            initial={{ rotate: -8 }}
            animate={{ rotate: 0 }}
            transition={{ type: 'spring', damping: 12, stiffness: 120, delay: 0.3 }}
            className="relative flex h-[92px] w-[92px] items-center justify-center rounded-[26px] bg-gradient-to-br from-blue-400 via-blue-500 to-blue-700 shadow-2xl shadow-blue-500/30 ring-1 ring-white/10"
          >
            <MapPin className="h-11 w-11 text-white" strokeWidth={2.5} />
          </motion.div>
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="text-[32px] font-extrabold tracking-tight text-white"
        >
          Aparcamientu
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="mt-1.5 text-[13px] font-medium text-white/25"
        >
          Aparcamiento colaborativo en España
        </motion.p>

        {/* Spinner */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.4 }}
          className="mt-12"
        >
          <div className="h-6 w-6 animate-spin rounded-full border-[2.5px] border-white/[0.06] border-t-blue-500" />
        </motion.div>
      </motion.div>

      {/* Bottom branding */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9, duration: 0.5 }}
        className="absolute bottom-8 flex items-center gap-2.5"
      >
        <div className="h-px w-8 bg-gradient-to-r from-transparent to-white/[0.06]" />
        <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/10">
          Hecho por VigilDigital
        </p>
        <div className="h-px w-8 bg-gradient-to-l from-transparent to-white/[0.06]" />
      </motion.div>
    </div>
  );
}
