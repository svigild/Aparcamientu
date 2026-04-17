const CACHE_KEY = 'aparcamientu-geocache';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

interface CacheEntry {
  address: string;
  ts: number;
}

function cacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(5)},${lng.toFixed(5)}`;
}

function loadCache(): Record<string, CacheEntry> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function saveCache(cache: Record<string, CacheEntry>) {
  // Prune expired entries before saving
  const now = Date.now();
  const pruned: Record<string, CacheEntry> = {};
  for (const [k, v] of Object.entries(cache)) {
    if (now - v.ts < CACHE_TTL_MS) pruned[k] = v;
  }
  localStorage.setItem(CACHE_KEY, JSON.stringify(pruned));
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const key = cacheKey(lat, lng);
  const cache = loadCache();

  // Check cache
  const cached = cache[key];
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.address;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=es`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Aparcamientu/1.0' },
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const addr = data.address ?? {};

    // Build a human-readable address
    const parts: string[] = [];
    const road = addr.road || addr.pedestrian || addr.footway || '';
    if (road) {
      parts.push(addr.house_number ? `${road}, ${addr.house_number}` : road);
    }
    const area = addr.suburb || addr.neighbourhood || addr.quarter || '';
    if (area) parts.push(area);

    const address = parts.length > 0 ? parts.join(' · ') : data.display_name?.split(',').slice(0, 2).join(',') || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

    // Cache result
    cache[key] = { address, ts: Date.now() };
    saveCache(cache);

    return address;
  } catch {
    // Fallback to coordinates
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}
