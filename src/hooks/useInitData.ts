import { useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useAppStore } from '../store/useAppStore';

export function useInitData(): void {
  const user = useAuthStore((s) => s.user);
  const fetchMyParkedCar = useAppStore((s) => s.fetchMyParkedCar);
  const fetchFreeSpots = useAppStore((s) => s.fetchFreeSpots);

  useEffect(() => {
    if (!user) return;

    fetchMyParkedCar(user.id);
    fetchFreeSpots();

    const interval = setInterval(fetchFreeSpots, 30_000);
    return () => clearInterval(interval);
  }, [user, fetchMyParkedCar, fetchFreeSpots]);
}
