import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  User,
  LogOut,
  Save,
  Lock,
  Trash2,
  MapPin,
  Clock,
  Shield,
  Star,
  ChevronDown,
  AlertTriangle,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/useAuthStore';
import { useAppStore } from '../store/useAppStore';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04, delayChildren: 0.1 } },
} as const;
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, damping: 24, stiffness: 200 } },
};

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const setScreen = useAuthStore((s) => s.setScreen);
  const logout = useAuthStore((s) => s.logout);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const changePassword = useAuthStore((s) => s.changePassword);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const isLoading = useAuthStore((s) => s.isLoading);
  const parkedCar = useAppStore((s) => s.parkedCar);
  const freeSpots = useAppStore((s) => s.freeSpots);

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  if (!user) return null;

  const handleSaveProfile = async () => {
    if (!displayName.trim()) {
      toast.error('El nombre no puede estar vacío');
      return;
    }
    try {
      await updateProfile({ displayName });
      toast.success('Perfil actualizado');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      toast.error('Rellena ambos campos');
      return;
    }
    try {
      await changePassword(currentPassword, newPassword);
      toast.success('Contraseña cambiada');
      setCurrentPassword('');
      setNewPassword('');
      setShowPasswordSection(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteAccount();
      toast.success('Cuenta eliminada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Sesión cerrada');
  };

  const createdDate = new Date(user.createdAt);
  const memberYear = createdDate.getFullYear();
  const memberMonth = createdDate.toLocaleDateString('es-ES', { month: 'long' });

  const repStars = Math.max(0, Math.min(5, Math.round(user.reputation / 20)));
  const canDelete = deleteConfirmText.toUpperCase() === 'ELIMINAR';

  return (
    <div className="relative flex h-[100dvh] w-screen flex-col bg-gray-950">
      {/* Background glows */}
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-80 w-80 rounded-full bg-blue-600/6 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/2 right-0 h-60 w-60 rounded-full bg-amber-500/4 blur-[100px]" />

      {/* Header */}
      <div className="relative z-10 flex items-center gap-3 px-4 py-4">
        <button
          onClick={() => setScreen('map')}
          className="flex h-10 w-10 items-center justify-center rounded-2xl text-white/40 transition-all duration-200 active:bg-white/[0.06] active:text-white/60"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-[18px] font-extrabold tracking-tight text-white">Mi perfil</h1>
      </div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 flex-1 overflow-y-auto px-4 pb-10"
      >
        {/* Avatar + info card */}
        <motion.div variants={item} className="mb-7 flex flex-col items-center pt-2 pb-4">
          <div className="relative mb-4">
            <div className="absolute -inset-2 rounded-full bg-blue-500/10 blur-xl" />
            <div className="relative flex h-[88px] w-[88px] items-center justify-center rounded-full bg-gradient-to-br from-gray-800 to-gray-900 ring-2 ring-white/[0.06] shadow-xl">
              <User className="h-10 w-10 text-white/25" />
            </div>
            {user.role === 'moderator' && (
              <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 shadow-lg shadow-amber-500/30 ring-2 ring-gray-950">
                <Shield className="h-3.5 w-3.5 text-white" />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <p className="text-xl font-extrabold tracking-tight text-white">{user.displayName}</p>
            {user.role === 'moderator' && (
              <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Mod
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[13px] font-medium text-white/40">{user.email}</p>

          {/* Reputation */}
          <div className="mt-3 flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 ${i < repStars ? 'fill-amber-400 text-amber-400' : 'text-white/[0.06]'}`}
              />
            ))}
            <span className="ml-2 text-[11px] font-bold text-amber-400/70">{user.reputation} pts</span>
          </div>
        </motion.div>

        {user.role === 'moderator' && (
          <motion.button
            variants={item}
            onClick={() => setScreen('admin')}
            className="mb-5 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-amber-500/15 bg-amber-500/[0.04] py-4 text-[14px] font-bold text-amber-400 transition-all duration-200 active:bg-amber-500/10"
          >
            <Shield className="h-4 w-4" />
            Panel de moderador
          </motion.button>
        )}

        {/* Stats */}
        <motion.div variants={item} className="mb-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-white/[0.04] bg-white/[0.03] p-4 text-center">
            <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
              <MapPin className="h-4 w-4 text-amber-400" />
            </div>
            <p className="text-2xl font-extrabold tracking-tight text-white">{parkedCar ? 1 : 0}</p>
            <p className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-white/45">Aparcamientos</p>
          </div>
          <div className="rounded-2xl border border-white/[0.04] bg-white/[0.03] p-4 text-center">
            <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
              <MapPin className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-extrabold tracking-tight text-white">{freeSpots.length}</p>
            <p className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-white/45">Publicados</p>
          </div>
          <div className="rounded-2xl border border-white/[0.04] bg-white/[0.03] p-4 text-center">
            <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
              <Clock className="h-4 w-4 text-blue-400" />
            </div>
            <p className="text-2xl font-extrabold tracking-tight text-white">{memberYear}</p>
            <p className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-white/45">Miembro desde {memberMonth}</p>
          </div>
        </motion.div>

        {/* Edit name */}
        <motion.div variants={item} className="mb-3 rounded-2xl border border-white/[0.04] bg-white/[0.03] p-5">
          <label className="mb-3 block text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">Nombre</label>
          <div className="flex gap-2.5">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="flex-1 rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-3 text-[14px] text-white outline-none backdrop-blur-sm transition-all duration-200 focus:border-blue-500/40 focus:bg-white/[0.06] focus:ring-1 focus:ring-blue-500/30"
            />
            <button
              onClick={handleSaveProfile}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 px-5 py-3 text-[12px] font-bold text-white shadow-md shadow-blue-600/20 transition-all duration-200 active:scale-95 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Guardar
            </button>
          </div>
        </motion.div>

        {/* Change password */}
        <motion.div variants={item} className="mb-3 rounded-2xl border border-white/[0.04] bg-white/[0.03] p-5">
          <button
            onClick={() => setShowPasswordSection(!showPasswordSection)}
            className="flex w-full items-center justify-between text-[14px] font-bold text-white/50"
          >
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-white/25" />
              Cambiar contraseña
            </div>
            <ChevronDown className={`h-4 w-4 text-white/25 transition-transform duration-300 ${showPasswordSection ? 'rotate-180' : ''}`} />
          </button>

          {showPasswordSection && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="mt-4 space-y-3 overflow-hidden"
            >
              <input
                type="password"
                placeholder="Contraseña actual"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-3 text-[14px] text-white placeholder-white/30 outline-none backdrop-blur-sm transition-all duration-200 focus:border-blue-500/40 focus:bg-white/[0.06] focus:ring-1 focus:ring-blue-500/30"
              />
              <input
                type="password"
                placeholder="Nueva contraseña"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-3 text-[14px] text-white placeholder-white/30 outline-none backdrop-blur-sm transition-all duration-200 focus:border-blue-500/40 focus:bg-white/[0.06] focus:ring-1 focus:ring-blue-500/30"
              />
              <button
                onClick={handleChangePassword}
                disabled={isLoading}
                className="w-full rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 py-3 text-[13px] font-bold text-white shadow-md shadow-blue-600/20 transition-all duration-200 active:scale-[0.98] disabled:opacity-50"
              >
                Actualizar contraseña
              </button>
            </motion.div>
          )}
        </motion.div>

        {/* Logout */}
        <motion.button
          variants={item}
          onClick={handleLogout}
          className="mb-3 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-white/[0.04] bg-white/[0.03] py-4 text-[14px] font-bold text-white/40 transition-all duration-200 active:bg-white/[0.06] active:text-white/60"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </motion.button>

        {/* Delete account trigger */}
        <motion.div variants={item} className="rounded-2xl border border-red-500/10 bg-red-500/[0.03] p-5">
          <button
            onClick={() => setShowDeleteModal(true)}
            className="flex w-full items-center justify-center gap-2.5 text-[14px] font-bold text-red-400/60 transition-all duration-200 active:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
            Eliminar cuenta
          </button>
        </motion.div>

        {/* Footer */}
        <div className="mt-8 flex items-center justify-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/[0.04]" />
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/15">
            Hecho por VigilDigital
          </p>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/[0.04]" />
        </div>
      </motion.div>

      {/* ── Delete Account Modal ──────────────────────────── */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 backdrop-blur-md px-6"
            onClick={() => { setShowDeleteModal(false); setDeleteConfirmText(''); }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              transition={{ type: 'spring' as const, damping: 24, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-[24px] border border-red-500/15 bg-gray-900 p-6 shadow-2xl shadow-red-900/20"
            >
              {/* Close button */}
              <div className="mb-4 flex justify-end">
                <button
                  onClick={() => { setShowDeleteModal(false); setDeleteConfirmText(''); }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white/30 transition-colors active:bg-white/[0.06] active:text-white/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Icon */}
              <div className="mb-5 flex justify-center">
                <div className="relative">
                  <div className="absolute inset-0 rounded-2xl bg-red-500/20 blur-xl" />
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-400 to-red-600 shadow-lg shadow-red-500/25">
                    <AlertTriangle className="h-8 w-8 text-white" />
                  </div>
                </div>
              </div>

              <h3 className="text-center text-[18px] font-extrabold tracking-tight text-white">
                Eliminar cuenta
              </h3>
              <p className="mt-2 text-center text-[13px] font-medium leading-relaxed text-white/50">
                Esta acción es <span className="font-bold text-red-400">permanente e irreversible</span>. Se eliminarán todos tus datos, huecos publicados y tu historial de aparcamientos.
              </p>

              {/* Confirmation input */}
              <div className="mt-5">
                <p className="mb-2 text-[11px] font-bold text-white/50">
                  Escribe <span className="rounded bg-red-500/10 px-1.5 py-0.5 font-mono text-red-400">ELIMINAR</span> para confirmar:
                </p>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Escribe ELIMINAR"
                  autoComplete="off"
                  className={`w-full rounded-xl border px-4 py-3 text-[14px] text-white outline-none transition-all duration-200 ${
                    canDelete
                      ? 'border-red-500/40 bg-red-500/[0.06] ring-1 ring-red-500/20'
                      : 'border-white/[0.06] bg-white/[0.04]'
                  } placeholder-white/25 focus:border-red-500/40 focus:ring-1 focus:ring-red-500/20`}
                />
              </div>

              {/* Action buttons */}
              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => { setShowDeleteModal(false); setDeleteConfirmText(''); }}
                  className="flex-1 rounded-xl border border-white/[0.06] bg-white/[0.04] py-3.5 text-[13px] font-bold text-white/50 transition-all duration-200 active:bg-white/[0.08]"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={!canDelete || isLoading}
                  className="flex-1 rounded-xl bg-gradient-to-r from-red-500 to-red-600 py-3.5 text-[13px] font-bold text-white shadow-md shadow-red-600/20 transition-all duration-200 active:scale-[0.98] disabled:opacity-30 disabled:active:scale-100"
                >
                  {isLoading ? (
                    <div className="mx-auto h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    'Sí, eliminar mi cuenta'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
