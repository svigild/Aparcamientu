import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';

export function useGeolocation(): void {
  const setUserLocation = useAppStore((s) => s.setUserLocation);
  const setGeoPermission = useAppStore((s) => s.setGeoPermission);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoPermission('unsupported');
      return;
    }

    let cancelled = false;

    const startWatch = () => {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          if (cancelled) return;
          setGeoPermission('granted');
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          });
        },
        (err) => {
          if (cancelled) return;
          if (err.code === err.PERMISSION_DENIED) {
            setGeoPermission('denied');
          }
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
      );
    };

    // Query Permissions API to get an immediate state when available
    if ('permissions' in navigator) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((status) => {
          if (cancelled) return;
          setGeoPermission(status.state as 'granted' | 'denied' | 'prompt');
          status.onchange = () => {
            setGeoPermission(status.state as 'granted' | 'denied' | 'prompt');
            if (status.state === 'granted' && watchIdRef.current === null) {
              startWatch();
            }
          };
          if (status.state !== 'denied') startWatch();
        })
        .catch(() => startWatch());
    } else {
      startWatch();
    }

    return () => {
      cancelled = true;
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [setUserLocation, setGeoPermission]);
}
