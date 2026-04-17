import { create } from 'zustand';
import type { GeoPosition, ParkedCar, FreeSpot } from '../types';
import * as parkingService from '../services/parking';

export type GeoPermissionState = 'unknown' | 'prompt' | 'granted' | 'denied' | 'unsupported';

interface AppState {
  geoPermission: GeoPermissionState;
  setGeoPermission: (state: GeoPermissionState) => void;
  userLocation: GeoPosition | null;
  parkedCar: ParkedCar | null;
  freeSpots: FreeSpot[];
  showFreeSpots: boolean;
  selectedSpot: FreeSpot | null;
  isReportModalOpen: boolean;
  reportModalCoords: { lat: number; lng: number } | null;

  setUserLocation: (location: GeoPosition) => void;

  setParkedCar: (car: ParkedCar | null) => void;
  fetchMyParkedCar: (userId: string) => Promise<void>;
  parkCar: (userId: string, lat: number, lng: number) => Promise<void>;
  clearParkedCar: (userId: string) => Promise<void>;

  setFreeSpots: (spots: FreeSpot[]) => void;
  fetchFreeSpots: () => Promise<void>;
  addFreeSpot: (spot: FreeSpot) => void;
  removeSpot: (spotId: string) => void;
  purgeExpiredSpots: () => void;

  selectSpot: (spot: FreeSpot | null) => void;
  toggleFreeSpots: () => void;
  openReportModal: (coords: { lat: number; lng: number } | null) => void;
  closeReportModal: () => void;
}

const SPOT_LIFETIME_MS = 15 * 60 * 1000;

export const useAppStore = create<AppState>()((set) => ({
  geoPermission: 'unknown',
  setGeoPermission: (state) => set({ geoPermission: state }),
  userLocation: null,
  parkedCar: null,
  freeSpots: [],
  showFreeSpots: true,
  selectedSpot: null,
  isReportModalOpen: false,
  reportModalCoords: null,

  setUserLocation: (location) => set({ userLocation: location }),

  setParkedCar: (car) => set({ parkedCar: car }),

  fetchMyParkedCar: async (userId) => {
    try {
      const car = await parkingService.fetchMyParkedCar(userId);
      set({ parkedCar: car });
    } catch { /* silent */ }
  },

  parkCar: async (userId, lat, lng) => {
    const car = await parkingService.saveParkingPosition(userId, lat, lng);
    set({ parkedCar: car });
  },

  clearParkedCar: async (userId) => {
    await parkingService.removeParkingPosition(userId);
    set({ parkedCar: null });
  },

  setFreeSpots: (spots) => set({ freeSpots: spots }),

  fetchFreeSpots: async () => {
    try {
      const spots = await parkingService.fetchActiveFreeSpots();
      set({ freeSpots: spots });
    } catch { /* silent */ }
  },

  addFreeSpot: (spot) =>
    set((state) => ({ freeSpots: [spot, ...state.freeSpots] })),

  removeSpot: (spotId) =>
    set((state) => ({
      freeSpots: state.freeSpots.filter((s) => s.id !== spotId),
      selectedSpot: state.selectedSpot?.id === spotId ? null : state.selectedSpot,
    })),

  purgeExpiredSpots: () =>
    set((state) => ({
      freeSpots: state.freeSpots.filter(
        (s) => s.status === 'active' && Date.now() - s.timestamp < SPOT_LIFETIME_MS,
      ),
    })),

  selectSpot: (spot) => set({ selectedSpot: spot }),
  toggleFreeSpots: () => set((s) => ({ showFreeSpots: !s.showFreeSpots })),
  openReportModal: (coords) => set({ isReportModalOpen: true, reportModalCoords: coords }),
  closeReportModal: () => set({ isReportModalOpen: false, reportModalCoords: null }),
}));
