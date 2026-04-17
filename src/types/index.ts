export interface GeoPosition {
  lat: number;
  lng: number;
  accuracy: number;
}

export type UserRole = 'user' | 'moderator';

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  reputation: number;
  createdAt: number;
}

export interface ParkedCar {
  id: string;
  userId: string;
  lat: number;
  lng: number;
  timestamp: number;
}

export type FreeSpotStatus = 'active' | 'expired' | 'claimed';

export interface FreeSpot {
  id: string;
  userId: string;
  reporterName: string;
  reporterReputation: number;
  lat: number;
  lng: number;
  photoUrl: string | null;
  status: FreeSpotStatus;
  reportCount: number;
  timestamp: number;
}

export interface SpotReport {
  id: string;
  spotId: string;
  userId: string;
  reason: 'unavailable' | 'occupied' | 'wrong_location' | 'spam';
  timestamp: number;
}

export type Screen = 'login' | 'register' | 'map' | 'profile' | 'admin';
