import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Screen } from '../types';
import * as authService from '../services/auth';

interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  currentScreen: Screen;

  setScreen: (screen: Screen) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  restoreSession: () => Promise<void>;
  logout: () => void;
  updateProfile: (updates: { displayName?: string; avatarUrl?: string | null }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      currentScreen: 'login',

      setScreen: (screen) => set({ currentScreen: screen }),

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const user = await authService.loginUser(email, password);
          set({ user, isAuthenticated: true, isLoading: false, currentScreen: 'map' });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      register: async (email, password, displayName) => {
        set({ isLoading: true });
        try {
          const user = await authService.registerUser(email, password, displayName);
          set({ user, isAuthenticated: true, isLoading: false, currentScreen: 'map' });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      restoreSession: async () => {
        try {
          const user = await authService.getSession();
          if (user) {
            set({ user, isAuthenticated: true, currentScreen: 'map' });
          }
        } catch { /* silent */ }
      },

      logout: async () => {
        await authService.logoutUser();
        set({ user: null, isAuthenticated: false, currentScreen: 'login' });
      },

      updateProfile: async (updates) => {
        const { user } = get();
        if (!user) throw new Error('No autenticado');
        set({ isLoading: true });
        try {
          const updated = await authService.updateProfile(user.id, updates);
          set({ user: updated, isLoading: false });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      changePassword: async (currentPassword, newPassword) => {
        const { user } = get();
        if (!user) throw new Error('No autenticado');
        set({ isLoading: true });
        try {
          await authService.changePassword(user.id, currentPassword, newPassword);
          set({ isLoading: false });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      deleteAccount: async () => {
        const { user } = get();
        if (!user) throw new Error('No autenticado');
        set({ isLoading: true });
        try {
          await authService.deleteAccount(user.id);
          set({ user: null, isAuthenticated: false, isLoading: false, currentScreen: 'login' });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },
    }),
    {
      name: 'aparcamientu-auth',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        currentScreen: state.isAuthenticated ? state.currentScreen : ('login' as const),
      }),
    },
  ),
);
