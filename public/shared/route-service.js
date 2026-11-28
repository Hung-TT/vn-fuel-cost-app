import { VIETNAM_LOCATIONS } from './vietnam-locations.js';

const EARTH_RADIUS_KM = 6371;
const OFFLINE_ROAD_FACTOR = 1.25;
const AVG_OFFLINE_SPEED_KMH = 55;

/**
 * Strips Vietnamese diacritics and punctuation for accent-insensitive location matching.
 */
export function normalizeVnText(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Matches a query string against built-in Vietnam provinces and travel hubs.
 * When allowFuzzy is false, only matches direct city/province/hub names so
 * detailed street or district queries can resolve precisely via Nominatim.
 */
export function findBuiltInLocation(query, { allowFuzzy = false } = {}) {
  const norm = normalizeVnText(query);
  if (!norm) return null;

  for (const loc of VIETNAM_LOCATIONS) {
    if (normalizeVnText(loc.name) === norm) {
      return { name: loc.name, lat: loc.lat, lng: loc.lng, source: 'builtin' };
    }
    if (loc.aliases?.some((alias) => alias === norm)) {
      return { name: loc.name, lat: loc.lat, lng: loc.lng, source: 'builtin' };
    }
  }

  for (const loc of VIETNAM_LOCATIONS) {
    const locNorm = normalizeVnText(loc.name);
    if (norm.length >= 4 && locNorm.includes(norm)) {
      return { name: loc.name, lat: loc.lat, lng: loc.lng, source: 'builtin' };
    }
  }

  if (allowFuzzy) {
    for (const loc of VIETNAM_LOCATIONS) {
      if (loc.aliases?.some((alias) => alias.length >= 4 && norm.includes(alias))) {
        return { name: loc.name, lat: loc.lat, lng: loc.lng, source: 'builtin' };
      }
    }
  }

  return null;
}

/**
 * Computes great-circle distance (km) between two WGS84 coordinates.
 */
export function haversineDistanceKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Estimates Vietnam road distance and travel duration from straight-line coordinates.
 */
export function estimateOfflineRoadRoute(origin, destination) {
  const straightKm = haversineDistanceKm(origin, destination);
  const distanceKm = Math.max(1, Number((straightKm * OFFLINE_ROAD_FACTOR).toFixed(1)));
  const durationMinutes = Math.max(5, Math.round((distanceKm / AVG_OFFLINE_SPEED_KMH) * 60));
  return {
    origin,
    destination,
    distanceKm,
    durationMinutes,
    source: 'estimated',
    sourceLabel: 'Ước tính đường bộ'
  };
}

/**
 * Formats travel duration in Vietnamese (e.g. "2 giờ 15 phút" or "45 phút").
 */
export function formatDurationVi(totalMinutes) {
  const mins = Math.max(1, Math.round(Number(totalMinutes) || 0));
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours === 0) return `${rem} phút`;
  if (rem === 0) return `${hours} giờ`;
  return `${hours} giờ ${rem} phút`;
}

async function fetchJsonWithTimeout(url, fetchImpl, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolves a Vietnamese place name/address to coordinates via built-in table first,
 * then OpenStreetMap Nominatim if not found locally.
 */
export async function resolveLocation(query, { fetchImpl = globalThis.fetch, timeoutMs = 6000 } = {}) {
  const cleaned = String(query || '').trim();
  if (!cleaned) {
    throw new Error('Vui lòng nhập tên địa điểm.');
  }

  const builtIn = findBuiltInLocation(cleaned);
  if (builtIn) return builtIn;

  if (typeof fetchImpl === 'function') {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&accept-language=vi&limit=1&q=${encodeURIComponent(cleaned)}`;
    try {
      const results = await fetchJsonWithTimeout(url, fetchImpl, timeoutMs);
      if (Array.isArray(results) && results.length > 0) {
        const hit = results[0];
        const lat = Number(hit.lat);
        const lng = Number(hit.lon);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          const shortDisplay = String(hit.display_name || cleaned)
            .split(',')
            .slice(0, 2)
            .join(',')
            .trim();
          return { name: shortDisplay || cleaned, lat, lng, source: 'nominatim' };
        }
      }
    } catch {
      // Fall back to fuzzy province/hub match if offline or Nominatim fails.
      const fuzzy = findBuiltInLocation(cleaned, { allowFuzzy: true });
      if (fuzzy) return fuzzy;
    }
  } else {
    const fuzzy = findBuiltInLocation(cleaned, { allowFuzzy: true });
    if (fuzzy) return fuzzy;
  }

  throw new Error(`Không tìm thấy địa điểm "${cleaned}". Hãy thử nhập tên tỉnh/thành hoặc địa danh cụ thể hơn.`);
}

/**
 * Resolves origin & destination and computes driving distance (OSRM real road distance
 * with automatic offline Haversine road-factor fallback).
 */
export async function calculateRouteDistance(
  originText,
  destinationText,
  { fetchImpl = globalThis.fetch, timeoutMs = 7000 } = {}
) {
  const originQuery = String(originText || '').trim();
  const destQuery = String(destinationText || '').trim();

  if (!originQuery || !destQuery) {
    throw new Error('Vui lòng nhập cả điểm xuất phát và điểm đến.');
  }

  const [origin, destination] = await Promise.all([
    resolveLocation(originQuery, { fetchImpl, timeoutMs }),
    resolveLocation(destQuery, { fetchImpl, timeoutMs })
  ]);

  if (normalizeVnText(origin.name) === normalizeVnText(destination.name) && haversineDistanceKm(origin, destination) < 0.2) {
    throw new Error('Điểm xuất phát và điểm đến đang trùng nhau.');
  }

  if (typeof fetchImpl === 'function') {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=false`;
    try {
      const data = await fetchJsonWithTimeout(osrmUrl, fetchImpl, timeoutMs);
      const route = data?.code === 'Ok' ? data.routes?.[0] : null;
      if (route && Number.isFinite(route.distance) && route.distance > 0) {
        return {
          origin,
          destination,
          distanceKm: Math.max(0.5, Number((route.distance / 1000).toFixed(1))),
          durationMinutes: Math.max(1, Math.round((Number(route.duration) || 0) / 60)),
          source: 'osrm',
          sourceLabel: 'Đường bộ thực tế (OSRM)'
        };
      }
    } catch {
      // Fall back cleanly to offline road estimate.
    }
  }

  return estimateOfflineRoadRoute(origin, destination);
}
