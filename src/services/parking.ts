import { supabase, IS_MOCK_MODE } from '../lib/supabase';
import type { ParkedCar, FreeSpot, SpotReport } from '../types';

// ── Parked Cars (private per user) ──────────────────────

export async function fetchMyParkedCar(userId: string): Promise<ParkedCar | null> {
  if (!IS_MOCK_MODE && supabase) {
    const { data, error } = await supabase
      .from('parked_cars')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return {
      id: data.id, userId: data.user_id,
      lat: data.lat, lng: data.lng,
      timestamp: new Date(data.created_at).getTime(),
    };
  }

  const key = `aparcamientu-car-${userId}`;
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

export async function saveParkingPosition(userId: string, lat: number, lng: number): Promise<ParkedCar> {
  if (!IS_MOCK_MODE && supabase) {
    const { data, error } = await supabase
      .from('parked_cars')
      .upsert({ user_id: userId, lat, lng }, { onConflict: 'user_id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id, userId: data.user_id,
      lat: data.lat, lng: data.lng,
      timestamp: new Date(data.created_at).getTime(),
    };
  }

  const car: ParkedCar = { id: crypto.randomUUID(), userId, lat, lng, timestamp: Date.now() };
  localStorage.setItem(`aparcamientu-car-${userId}`, JSON.stringify(car));
  return car;
}

export async function removeParkingPosition(userId: string): Promise<void> {
  if (!IS_MOCK_MODE && supabase) {
    const { error } = await supabase.from('parked_cars').delete().eq('user_id', userId);
    if (error) throw new Error(error.message);
    return;
  }
  localStorage.removeItem(`aparcamientu-car-${userId}`);
}

// ── Free Spots (community, only active) ─────────────────

export async function fetchActiveFreeSpots(): Promise<FreeSpot[]> {
  if (!IS_MOCK_MODE && supabase) {
    const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('free_spots')
      .select('*, profiles:user_id(display_name, reputation)')
      .eq('status', 'active')
      .gte('created_at', fifteenMinAgo)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      reporterName: row.profiles?.display_name ?? 'Anónimo',
      reporterReputation: row.profiles?.reputation ?? 0,
      lat: row.lat,
      lng: row.lng,
      photoUrl: row.photo_url,
      status: row.status,
      reportCount: row.report_count ?? 0,
      timestamp: new Date(row.created_at).getTime(),
    }));
  }

  const raw = localStorage.getItem('aparcamientu-freespots');
  const spots: FreeSpot[] = raw ? JSON.parse(raw) : [];
  const cutoff = Date.now() - 15 * 60 * 1000;
  return spots.filter((s) => s.status === 'active' && s.timestamp > cutoff);
}

export async function reportFreeSpot(
  userId: string,
  lat: number,
  lng: number,
  photoUrl: string | null,
  reporterName: string,
  reporterReputation: number,
): Promise<FreeSpot> {
  if (!IS_MOCK_MODE && supabase) {
    const { data, error } = await supabase
      .from('free_spots')
      .insert({ user_id: userId, lat, lng, photo_url: photoUrl, status: 'active' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id, userId: data.user_id,
      reporterName, reporterReputation,
      lat: data.lat, lng: data.lng,
      photoUrl: data.photo_url, status: data.status,
      reportCount: 0,
      timestamp: new Date(data.created_at).getTime(),
    };
  }

  const spot: FreeSpot = {
    id: crypto.randomUUID(), userId,
    reporterName, reporterReputation,
    lat, lng, photoUrl,
    status: 'active',
    reportCount: 0,
    timestamp: Date.now(),
  };
  const raw = localStorage.getItem('aparcamientu-freespots');
  const spots: FreeSpot[] = raw ? JSON.parse(raw) : [];
  spots.push(spot);
  localStorage.setItem('aparcamientu-freespots', JSON.stringify(spots));
  return spot;
}

export async function claimFreeSpot(spotId: string): Promise<void> {
  if (!IS_MOCK_MODE && supabase) {
    const { error } = await supabase
      .from('free_spots')
      .update({ status: 'claimed' })
      .eq('id', spotId);
    if (error) throw new Error(error.message);
    return;
  }

  const raw = localStorage.getItem('aparcamientu-freespots');
  const spots: FreeSpot[] = raw ? JSON.parse(raw) : [];
  const idx = spots.findIndex((s) => s.id === spotId);
  if (idx !== -1) {
    spots[idx].status = 'claimed';
    localStorage.setItem('aparcamientu-freespots', JSON.stringify(spots));
  }
}

// ── Spot reports ────────────────────────────────────────

// Threshold of "occupied" reports after which a spot auto-flips to claimed.
const OCCUPIED_REPORTS_THRESHOLD = 2;

export async function reportSpot(
  spotId: string,
  userId: string,
  reason: SpotReport['reason'],
): Promise<void> {
  if (!IS_MOCK_MODE && supabase) {
    await supabase.from('spot_reports').insert({ spot_id: spotId, user_id: userId, reason });
    await supabase.rpc('increment_report_count', { spot_id_arg: spotId });
    if (reason === 'occupied') {
      const { count } = await supabase
        .from('spot_reports')
        .select('id', { count: 'exact', head: true })
        .eq('spot_id', spotId)
        .eq('reason', 'occupied');
      if ((count ?? 0) >= OCCUPIED_REPORTS_THRESHOLD) {
        await supabase.from('free_spots').update({ status: 'claimed' }).eq('id', spotId);
      }
    }
    return;
  }

  const reportsKey = 'aparcamientu-spotreports';
  const raw = localStorage.getItem(reportsKey);
  const reports: SpotReport[] = raw ? JSON.parse(raw) : [];
  reports.push({ id: crypto.randomUUID(), spotId, userId, reason, timestamp: Date.now() });
  localStorage.setItem(reportsKey, JSON.stringify(reports));

  const spotsRaw = localStorage.getItem('aparcamientu-freespots');
  const spots: FreeSpot[] = spotsRaw ? JSON.parse(spotsRaw) : [];
  const idx = spots.findIndex((s) => s.id === spotId);
  if (idx !== -1) {
    spots[idx].reportCount = (spots[idx].reportCount ?? 0) + 1;

    const occupiedCount = reports.filter(
      (r) => r.spotId === spotId && r.reason === 'occupied',
    ).length;
    if (occupiedCount >= OCCUPIED_REPORTS_THRESHOLD) {
      spots[idx].status = 'claimed';
    } else if (spots[idx].reportCount >= 3) {
      spots[idx].status = 'expired';
    }

    localStorage.setItem('aparcamientu-freespots', JSON.stringify(spots));
  }
}

// ── Admin: list ALL spots (any status) ──────────────────

export async function fetchAllSpotsAdmin(): Promise<FreeSpot[]> {
  if (!IS_MOCK_MODE && supabase) {
    const { data, error } = await supabase
      .from('free_spots')
      .select('*, profiles:user_id(display_name, reputation)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      reporterName: row.profiles?.display_name ?? 'Anónimo',
      reporterReputation: row.profiles?.reputation ?? 0,
      lat: row.lat,
      lng: row.lng,
      photoUrl: row.photo_url,
      status: row.status,
      reportCount: row.report_count ?? 0,
      timestamp: new Date(row.created_at).getTime(),
    }));
  }

  const raw = localStorage.getItem('aparcamientu-freespots');
  const spots: FreeSpot[] = raw ? JSON.parse(raw) : [];
  return spots.sort((a, b) => b.timestamp - a.timestamp);
}

// ── Admin: restore a claimed/expired spot back to active ──

export async function restoreSpot(spotId: string): Promise<void> {
  if (!IS_MOCK_MODE && supabase) {
    const { error } = await supabase
      .from('free_spots')
      .update({ status: 'active', report_count: 0 })
      .eq('id', spotId);
    if (error) throw new Error(error.message);
    return;
  }

  const raw = localStorage.getItem('aparcamientu-freespots');
  const spots: FreeSpot[] = raw ? JSON.parse(raw) : [];
  const idx = spots.findIndex((s) => s.id === spotId);
  if (idx !== -1) {
    spots[idx].status = 'active';
    spots[idx].reportCount = 0;
    spots[idx].timestamp = Date.now();
    localStorage.setItem('aparcamientu-freespots', JSON.stringify(spots));
  }
}

// ── Admin: delete any spot ──────────────────────────────

export async function adminDeleteSpot(spotId: string): Promise<void> {
  if (!IS_MOCK_MODE && supabase) {
    await supabase.from('free_spots').delete().eq('id', spotId);
    return;
  }

  const raw = localStorage.getItem('aparcamientu-freespots');
  const spots: FreeSpot[] = raw ? JSON.parse(raw) : [];
  localStorage.setItem(
    'aparcamientu-freespots',
    JSON.stringify(spots.filter((s) => s.id !== spotId)),
  );
}
