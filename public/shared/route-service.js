import { VIETNAM_LOCATIONS } from './vietnam-locations.js';

const EARTH_RADIUS_KM = 6371;
const SHORT_OFFLINE_ROAD_FACTOR = 1.25;
const LONG_OFFLINE_ROAD_FACTOR = 1.4;
const AVG_OFFLINE_SPEED_KMH = 55;

const DOMESTIC_CORRIDORS = [
  {
    name: 'Đường Hồ Chí Minh / Tây Nguyên',
    waypoints: [
      { lat: 16.4637, lng: 107.5909 }, // Huế
      { lat: 13.9833, lng: 108.0 } // Pleiku
    ]
  },
  {
    name: 'Quốc lộ 1A / Cao tốc ven biển',
    waypoints: [
      { lat: 16.0544, lng: 108.2022 }, // Đà Nẵng
      { lat: 12.2388, lng: 109.1967 } // Nha Trang
    ]
  }
];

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
  const stripped = norm.replace(/^(?:thanh pho|tp|tinh)\s+/, '').trim();
  const candidates = stripped && stripped !== norm ? [norm, stripped] : [norm];

  for (const candidate of candidates) {
    for (const loc of VIETNAM_LOCATIONS) {
      if (normalizeVnText(loc.name) === candidate) {
        return { name: loc.name, lat: loc.lat, lng: loc.lng, source: 'builtin' };
      }
      if (loc.aliases?.some((alias) => alias === candidate)) {
        return { name: loc.name, lat: loc.lat, lng: loc.lng, source: 'builtin' };
      }
    }

    for (const loc of VIETNAM_LOCATIONS) {
      const locNorm = normalizeVnText(loc.name);
      if (candidate.length >= 4 && locNorm.includes(candidate)) {
        return { name: loc.name, lat: loc.lat, lng: loc.lng, source: 'builtin' };
      }
    }
  }

  if (allowFuzzy) {
    for (const loc of VIETNAM_LOCATIONS) {
      const locNorm = normalizeVnText(loc.name);
      if (locNorm.length >= 4 && norm.includes(locNorm)) {
        return { name: loc.name, lat: loc.lat, lng: loc.lng, source: 'builtin' };
      }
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
 * Checks whether an OSRM route geometry exits Vietnam's western border into Laos or Cambodia.
 */
export function routeLeavesVietnamCorridor(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length === 0) return false;
  for (const point of coordinates) {
    if (!Array.isArray(point) || point.length < 2) continue;
    const [lng, lat] = point;
    if (lat >= 16.0 && lat <= 18.4 && lng < 105.85) return true;
    if (lat >= 14.5 && lat < 16.0 && lng < 107.25) return true;
    if (lat >= 12.1 && lat < 14.5 && lng < 107.25) return true;
    if (lat >= 11.6 && lat < 12.1 && lng < 106.45) return true;
  }
  return false;
}

/**
 * Estimates Vietnam road distance and travel duration from straight-line coordinates.
 */
export function estimateOfflineRoadRoute(origin, destination) {
  const straightKm = haversineDistanceKm(origin, destination);
  const factor = straightKm >= 700 ? LONG_OFFLINE_ROAD_FACTOR : SHORT_OFFLINE_ROAD_FACTOR;
  const distanceKm = Math.max(1, Number((straightKm * factor).toFixed(1)));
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

async function queryOsrmPoints(points, fetchImpl, timeoutMs) {
  const coordPath = points.map((p) => `${p.lng},${p.lat}`).join(';');
  const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordPath}?overview=simplified&geometries=geojson`;
  const data = await fetchJsonWithTimeout(osrmUrl, fetchImpl, timeoutMs);
  const route = data?.code === 'Ok' ? data.routes?.[0] : null;
  if (!route || !Number.isFinite(route.distance) || route.distance <= 0) {
    return null;
  }
  return {
    distanceKm: Math.max(0.5, Number((route.distance / 1000).toFixed(1))),
    durationMinutes: Math.max(1, Math.round((Number(route.duration) || 0) / 60)),
    coordinates: route.geometry?.coordinates || []
  };
}

function buildDomesticWaypointList(origin, destination, corridorWaypoints) {
  const minLat = Math.min(origin.lat, destination.lat) + 0.4;
  const maxLat = Math.max(origin.lat, destination.lat) - 0.4;
  const filtered = corridorWaypoints.filter((wp) => wp.lat > minLat && wp.lat < maxLat);
  if (origin.lat < destination.lat) {
    return [...filtered].reverse();
  }
  return filtered;
}

/**
 * Resolves origin & destination and computes driving distance (OSRM real road distance
 * constrained to domestic Vietnam corridors when needed, with offline Haversine fallback).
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
    try {
      const direct = await queryOsrmPoints([origin, destination], fetchImpl, timeoutMs);
      if (direct) {
        if (!routeLeavesVietnamCorridor(direct.coordinates)) {
          return {
            origin,
            destination,
            distanceKm: direct.distanceKm,
            durationMinutes: direct.durationMinutes,
            source: 'osrm',
            sourceLabel: 'Đường bộ thực tế (OSRM)'
          };
        }

        // Direct OSRM path crossed Laos/Cambodia; re-route strictly inside Vietnam in parallel.
        const corridorResults = await Promise.all(
          DOMESTIC_CORRIDORS.map(async (corridor) => {
            const midpoints = buildDomesticWaypointList(origin, destination, corridor.waypoints);
            if (midpoints.length === 0) return null;
            try {
              const domestic = await queryOsrmPoints([origin, ...midpoints, destination], fetchImpl, timeoutMs);
              if (domestic && !routeLeavesVietnamCorridor(domestic.coordinates)) {
                return domestic;
              }
            } catch {
              return null;
            }
            return null;
          })
        );
        const candidates = corridorResults.filter(Boolean);

        if (candidates.length > 0) {
          candidates.sort((a, b) => a.distanceKm - b.distanceKm);
          const best = candidates[0];
          return {
            origin,
            destination,
            distanceKm: best.distanceKm,
            durationMinutes: best.durationMinutes,
            source: 'osrm',
            sourceLabel: 'Đường bộ nội địa VN (OSRM)'
          };
        }
      }
    } catch {
      // Fall back cleanly to offline road estimate.
    }
  }

  return estimateOfflineRoadRoute(origin, destination);
}
