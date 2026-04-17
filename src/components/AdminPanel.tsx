import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Shield,
  Trash2,
  MapPin,
  Users as UsersIcon,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/useAuthStore';
import { useAppStore } from '../store/useAppStore';
import { adminDeleteSpot, fetchAllSpotsAdmin, restoreSpot } from '../services/parking';
import type { FreeSpot } from '../types';

type Tab = 'spots' | 'users';

interface StoredUserPublic {
  id: string;
  email: string;
  displayName: string;
  role: string;
  reputation: number;
}

function loadMockUsers(): StoredUserPublic[] {
  try {
    const raw = localStorage.getItem('aparcamientu-users');
    if (!raw) return [];
    const arr = JSON.parse(raw) as StoredUserPublic[];
    return arr.map((u) => ({
      id: u.id,
      email: u.email,
      displayName: u.displayName,
      role: u.role,
      reputation: u.reputation,
    }));
  } catch {
    return [];
  }
}

function deleteMockUser(userId: string) {
  try {
    const raw = localStorage.getItem('aparcamientu-users');
    if (!raw) return;
    const arr = JSON.parse(raw);
    localStorage.setItem(
      'aparcamientu-users',
      JSON.stringify(arr.filter((u: { id: string }) => u.id !== userId)),
    );
  } catch { /* ignore */ }
}

export default function AdminPanel() {
  const user = useAuthStore((s) => s.user);
  const setScreen = useAuthStore((s) => s.setScreen);
  const removeSpot = useAppStore((s) => s.removeSpot);
  const fetchFreeSpots = useAppStore((s) => s.fetchFreeSpots);

  const [tab, setTab] = useState<Tab>('spots');
  const [users, setUsers] = useState<StoredUserPublic[]>([]);
  const [allSpots, setAllSpots] = useState<FreeSpot[]>([]);

  const reloadSpots = async () => {
    try {
      const spots = await fetchAllSpotsAdmin();
      setAllSpots(spots);
    } catch {
      toast.error('Error al cargar huecos');
    }
  };

  useEffect(() => {
    reloadSpots();
    setUsers(loadMockUsers());
  }, []);

  if (!user || user.role !== 'moderator') {
    return (
      <div className="flex h-[100dvh] w-screen items-center justify-center bg-gray-950 text-white">
        <p className="text-white/30 font-medium">Acceso denegado</p>
      </div>
    );
  }

  const handleDeleteSpot = async (spotId: string) => {
    try {
      await adminDeleteSpot(spotId);
      removeSpot(spotId);
      await reloadSpots();
      toast.success('Hueco eliminado');
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const handleRestoreSpot = async (spotId: string) => {
    try {
      await restoreSpot(spotId);
      await reloadSpots();
      await fetchFreeSpots();
      toast.success('Hueco marcado como libre');
    } catch {
      toast.error('Error al restaurar');
    }
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === user.id) {
      toast.error('No puedes eliminarte a ti mismo');
      return;
    }
    deleteMockUser(userId);
    setUsers(loadMockUsers());
    toast.success('Usuario eliminado');
  };

  return (
    <div className="flex h-[100dvh] w-screen flex-col bg-gray-950">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-white/[0.04] px-4 py-4">
        <button
          onClick={() => setScreen('map')}
          className="flex h-10 w-10 items-center justify-center rounded-2xl text-white/30 transition-all duration-200 active:bg-white/[0.06] active:text-white/60"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
          <Shield className="h-4 w-4 text-amber-400" />
        </div>
        <h1 className="text-[18px] font-extrabold tracking-tight text-white">Panel de moderador</h1>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/[0.04]">
        <TabButton active={tab === 'spots'} onClick={() => setTab('spots')} icon={<MapPin className="h-4 w-4" />} label="Huecos" />
        <TabButton active={tab === 'users'} onClick={() => setTab('users')} icon={<UsersIcon className="h-4 w-4" />} label="Usuarios" />
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex-1 overflow-y-auto px-4 py-4"
      >
        {tab === 'spots' && (
          <div className="space-y-2.5">
            {allSpots.length === 0 && (
              <p className="text-center text-[14px] font-medium text-white/20 py-12">No hay huecos publicados</p>
            )}
            {allSpots.map((spot) => {
              const statusCls =
                spot.status === 'active'
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : spot.status === 'claimed'
                  ? 'bg-amber-500/10 text-amber-400'
                  : 'bg-white/[0.04] text-white/30';
              const canRestore = spot.status !== 'active';
              return (
                <div
                  key={spot.id}
                  className="rounded-2xl border border-white/[0.04] bg-white/[0.03] p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[14px] font-bold text-white truncate">{spot.reporterName}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${statusCls}`}>
                        {spot.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium font-mono text-white/20">
                      {spot.lat.toFixed(4)}, {spot.lng.toFixed(4)}
                    </p>
                    <p className="text-[11px] font-medium text-white/20">
                      {spot.reportCount} reportes
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {canRestore && (
                      <button
                        onClick={() => handleRestoreSpot(spot.id)}
                        title="Marcar como libre"
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/[0.06] text-emerald-400 transition-all duration-200 active:bg-emerald-500/15"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteSpot(spot.id)}
                      title="Eliminar"
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/[0.06] text-red-400 transition-all duration-200 active:bg-red-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-2.5">
            {users.length === 0 && (
              <p className="text-center text-[14px] font-medium text-white/20 py-12">No hay usuarios registrados</p>
            )}
            {users.map((u) => (
              <div
                key={u.id}
                className="rounded-2xl border border-white/[0.04] bg-white/[0.03] p-4 flex items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[14px] font-bold text-white truncate">{u.displayName}</p>
                    {u.role === 'moderator' && (
                      <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-400">
                        MOD
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-white/20 truncate">{u.email}</p>
                  <p className="text-[11px] font-medium text-white/20">Reputación: {u.reputation} pts</p>
                </div>
                <button
                  onClick={() => handleDeleteUser(u.id)}
                  disabled={u.id === user.id}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/[0.06] text-red-400 transition-all duration-200 active:bg-red-500/15 disabled:opacity-20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-2 py-3.5 text-[12px] font-bold uppercase tracking-wider transition-all duration-200 ${
        active ? 'border-b-2 border-amber-400 text-white' : 'text-white/25 active:text-white/40'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
