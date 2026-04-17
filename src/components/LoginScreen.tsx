import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, LogIn, MapPin, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/useAuthStore';
import AuthMapBackground from './AuthMapBackground';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.2 } },
} as const;
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, damping: 24, stiffness: 200 } },
};

/** Google "G" logo (official multi-color) */
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A11.96 11.96 0 0 0 1 12c0 1.94.46 3.77 1.18 5.07l3.66-2.98z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

/** Apple logo (white) */
function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.32 2.32-2.11 4.45-3.74 4.25z" />
    </svg>
  );
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const login = useAuthStore((s) => s.login);
  const setScreen = useAuthStore((s) => s.setScreen);
  const isLoading = useAuthStore((s) => s.isLoading);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Rellena todos los campos');
      return;
    }
    try {
      await login(email, password);
      toast.success('Sesión iniciada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al iniciar sesión');
    }
  };

  const handleGoogleLogin = () => {
    toast('Google Sign-In próximamente', { icon: '🔜' });
  };

  const handleAppleLogin = () => {
    toast('Apple Sign-In próximamente', { icon: '🔜' });
  };

  return (
    <div className="relative flex h-[100dvh] w-screen flex-col items-center justify-center overflow-hidden bg-gray-950">
      <AuthMapBackground />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 w-full max-w-[380px] px-6"
      >
        {/* Logo */}
        <motion.div variants={item} className="mb-8 flex flex-col items-center">
          <div className="relative mb-5">
            <div className="absolute -inset-4 rounded-[30px] bg-blue-500/20 blur-2xl" />
            <div className="relative flex h-[72px] w-[72px] items-center justify-center rounded-[22px] bg-gradient-to-br from-blue-400 via-blue-500 to-blue-700 shadow-2xl shadow-blue-600/30 ring-1 ring-white/10">
              <MapPin className="h-9 w-9 text-white" strokeWidth={2.5} />
            </div>
          </div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-white">Aparcamientu</h1>
          <p className="mt-1 text-[13px] font-medium text-white/40">
            Aparcamiento colaborativo en España
          </p>
        </motion.div>

        {/* Glass card */}
        <motion.div
          variants={item}
          className="rounded-[22px] border border-white/[0.06] bg-white/[0.04] p-6 shadow-2xl shadow-black/40 backdrop-blur-2xl"
        >
          {/* SSO Buttons */}
          <div className="space-y-2.5 mb-5">
            <button
              onClick={handleGoogleLogin}
              className="group flex w-full items-center justify-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-3.5 text-[14px] font-bold text-white transition-all duration-200 active:scale-[0.98] active:bg-white/[0.09]"
            >
              <GoogleIcon />
              Continuar con Google
            </button>
            <button
              onClick={handleAppleLogin}
              className="group flex w-full items-center justify-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-3.5 text-[14px] font-bold text-white transition-all duration-200 active:scale-[0.98] active:bg-white/[0.09]"
            >
              <AppleIcon />
              Continuar con Apple
            </button>
          </div>

          {/* Divider */}
          <div className="mb-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.06]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/30">o</span>
            <div className="h-px flex-1 bg-white/[0.06]" />
          </div>

          {/* Email/Password form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="mb-2 block text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                className="w-full rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-3.5 text-[15px] text-white placeholder-white/30 outline-none backdrop-blur-sm transition-all duration-200 focus:border-blue-500/40 focus:bg-white/[0.06] focus:ring-1 focus:ring-blue-500/30"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-2 block text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-3.5 pr-12 text-[15px] text-white placeholder-white/30 outline-none backdrop-blur-sm transition-all duration-200 focus:border-blue-500/40 focus:bg-white/[0.06] focus:ring-1 focus:ring-blue-500/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-white/30 transition-all duration-200 active:text-white/50"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-[17px] w-[17px]" /> : <Eye className="h-[17px] w-[17px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="group mt-2 flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 px-4 py-4 text-[15px] font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100"
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <>
                  <LogIn className="h-[17px] w-[17px]" />
                  Iniciar sesión
                  <ArrowRight className="h-4 w-4 opacity-30 transition-transform duration-200 group-active:translate-x-0.5" />
                </>
              )}
            </button>
          </form>
        </motion.div>

        <motion.div variants={item} className="mt-6 text-center">
          <p className="text-[13px] font-medium text-white/40">
            ¿No tienes cuenta?{' '}
            <button
              onClick={() => setScreen('register')}
              className="font-bold text-blue-400 transition-colors active:text-blue-300"
            >
              Regístrate gratis
            </button>
          </p>
        </motion.div>

        <motion.div variants={item} className="mt-8 flex items-center justify-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/[0.04]" />
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/15">
            Hecho por VigilDigital
          </p>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/[0.04]" />
        </motion.div>
      </motion.div>
    </div>
  );
}
