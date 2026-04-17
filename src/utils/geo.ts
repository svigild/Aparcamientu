const EARTH_RADIUS_M = 6_371_000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/** Estimated walking time at ~5 km/h. Returns "~X min" or "~X h Y min". */
export function formatWalkingTime(meters: number): string {
  const minutes = Math.ceil(meters / 83.33); // 5 km/h ≈ 83.33 m/min
  if (minutes < 1) return '< 1 min';
  if (minutes < 60) return `~${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `~${h} h ${m} min` : `~${h} h`;
}

// ── Distance-based greedy clustering ─────────────────────

export interface Clusterable {
  lat: number;
  lng: number;
}

export interface Cluster<T extends Clusterable> {
  lat: number;
  lng: number;
  items: T[];
}

/**
 * Greedy spatial clustering: each item joins an existing cluster if it
 * lies within `radiusMeters` of the cluster centroid; otherwise it
 * forms a new cluster. The centroid is the running average of all
 * member coordinates.
 */
export function clusterByDistance<T extends Clusterable>(
  items: T[],
  radiusMeters: number,
): Cluster<T>[] {
  const clusters: Cluster<T>[] = [];

  for (const item of items) {
    let joined = false;
    for (const c of clusters) {
      if (haversineDistance(c.lat, c.lng, item.lat, item.lng) <= radiusMeters) {
        c.items.push(item);
        // Recompute centroid
        const n = c.items.length;
        c.lat = c.lat + (item.lat - c.lat) / n;
        c.lng = c.lng + (item.lng - c.lng) / n;
        joined = true;
        break;
      }
    }
    if (!joined) {
      clusters.push({ lat: item.lat, lng: item.lng, items: [item] });
    }
  }

  return clusters;
}

/**
 * Pixel resolution at a given latitude/zoom for Web Mercator (Leaflet).
 * Returns meters per CSS pixel — useful for choosing a clustering radius
 * that scales naturally with the current zoom level.
 */
export function metersPerPixel(latitude: number, zoom: number): number {
  return (Math.cos((latitude * Math.PI) / 180) * 2 * Math.PI * EARTH_RADIUS_M) / (256 * Math.pow(2, zoom));
}
