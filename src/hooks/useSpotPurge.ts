import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

const PURGE_INTERVAL_MS = 30_000;

export function useSpotPurge(): void {
  const purgeExpiredSpots = useAppStore((s) => s.purgeExpiredSpots);

  useEffect(() => {
    purgeExpiredSpots();
    const interval = setInterval(purgeExpiredSpots, PURGE_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [purgeExpiredSpots]);
}
