import { useEffect, useRef, useMemo, useCallback, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { useAppStore } from '../store/useAppStore';
import { userIcon, carIcon, createFreeSpotIcon, createClusterIcon } from './markers';
import { clusterByDistance, metersPerPixel } from '../utils/geo';
import type { FreeSpot } from '../types';

const SPOT_LIFETIME_MS = 15 * 60 * 1000;
const DEFAULT_CENTER: [number, number] = [43.3614, -5.8493];
const DEFAULT_ZOOM = 16;

function MapAutoCenter() {
  const map = useMap();
  const userLocation = useAppStore((s) => s.userLocation);
  const hasCentered = useRef(false);

  useEffect(() => {
    if (userLocation && !hasCentered.current) {
      map.setView([userLocation.lat, userLocation.lng], DEFAULT_ZOOM);
      hasCentered.current = true;
    }
  }, [userLocation, map]);

  return null;
}

export function useRecenterMap() {
  const mapRef = useRef<L.Map | null>(null);

  const recenter = useCallback(() => {
    const userLocation = useAppStore.getState().userLocation;
    if (mapRef.current && userLocation) {
      mapRef.current.setView([userLocation.lat, userLocation.lng], DEFAULT_ZOOM, { animate: true });
    }
  }, []);

  return { mapRef, recenter };
}

function MapRefSetter({ mapRef }: { mapRef: React.MutableRefObject<L.Map | null> }) {
  const map = useMap();
  useEffect(() => { mapRef.current = map; }, [map, mapRef]);
  return null;
}

function MapTapHandler() {
  const openReportModal = useAppStore((s) => s.openReportModal);

  useMapEvents({
    contextmenu(e) {
      openReportModal({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });

  return null;
}

function FreeSpotMarkers() {
  const map = useMap();
  const freeSpots = useAppStore((s) => s.freeSpots);
  const showFreeSpots = useAppStore((s) => s.showFreeSpots);
  const selectSpot = useAppStore((s) => s.selectSpot);
  const [zoom, setZoom] = useState(() => map.getZoom());
  const [centerLat, setCenterLat] = useState(() => map.getCenter().lat);

  useMapEvents({
    zoomend: () => {
      setZoom(map.getZoom());
      setCenterLat(map.getCenter().lat);
    },
    moveend: () => setCenterLat(map.getCenter().lat),
  });

  const activeSpots = useMemo(
    () => freeSpots.filter((s) => s.status === 'active'),
    [freeSpots],
  );

  // Cluster radius scales with zoom: ~50 px on screen
  const clusterRadiusM = useMemo(() => {
    const px = metersPerPixel(centerLat, zoom);
    return px * 50;
  }, [centerLat, zoom]);

  const clusters = useMemo(
    () => (zoom >= 18 ? activeSpots.map((s) => ({ lat: s.lat, lng: s.lng, items: [s] })) : clusterByDistance(activeSpots, clusterRadiusM)),
    [activeSpots, clusterRadiusM, zoom],
  );

  const handleSpotClick = useCallback(
    (spot: FreeSpot) => () => selectSpot(spot),
    [selectSpot],
  );

  const handleClusterClick = useCallback(
    (lat: number, lng: number) => () => {
      const targetZoom = Math.min((map.getZoom() ?? 16) + 2, 19);
      map.setView([lat, lng], targetZoom, { animate: true });
    },
    [map],
  );

  if (!showFreeSpots) return null;

  return (
    <>
      {clusters.map((c) => {
        if (c.items.length === 1) {
          const spot = c.items[0];
          const age = Date.now() - spot.timestamp;
          const ageMinutes = Math.round(age / 60_000);
          const remaining = Math.max(0, 1 - age / SPOT_LIFETIME_MS);
          const opacity = Math.max(0.3, remaining);
          return (
            <Marker
              key={spot.id}
              position={[spot.lat, spot.lng]}
              icon={createFreeSpotIcon(opacity, ageMinutes)}
              eventHandlers={{ click: handleSpotClick(spot) }}
            />
          );
        }
        return (
          <Marker
            key={`cluster-${c.lat.toFixed(5)}-${c.lng.toFixed(5)}-${c.items.length}`}
            position={[c.lat, c.lng]}
            icon={createClusterIcon(c.items.length)}
            eventHandlers={{ click: handleClusterClick(c.lat, c.lng) }}
          />
        );
      })}
    </>
  );
}

interface MapViewProps {
  mapRef: React.MutableRefObject<L.Map | null>;
}

export default function MapView({ mapRef }: MapViewProps) {
  const userLocation = useAppStore((s) => s.userLocation);
  const parkedCar = useAppStore((s) => s.parkedCar);

  const center: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lng]
    : DEFAULT_CENTER;

  return (
    <MapContainer
      center={center}
      zoom={DEFAULT_ZOOM}
      className="h-full w-full"
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" maxZoom={19} />
      <MapAutoCenter />
      <MapRefSetter mapRef={mapRef} />
      <MapTapHandler />

      {userLocation && (
        <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon} interactive={false} />
      )}

      {parkedCar && (
        <Marker position={[parkedCar.lat, parkedCar.lng]} icon={carIcon} />
      )}

      <FreeSpotMarkers />
    </MapContainer>
  );
}
