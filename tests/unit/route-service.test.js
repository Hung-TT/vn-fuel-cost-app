import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRouteDistance,
  estimateOfflineRoadRoute,
  findBuiltInLocation,
  formatDurationVi,
  haversineDistanceKm,
  normalizeVnText,
  resolveLocation,
  routeLeavesVietnamCorridor
} from '../../public/shared/route-service.js';

describe('normalizeVnText & findBuiltInLocation', () => {
  it('matches Vietnamese cities with or without diacritics and common aliases', () => {
    assert.equal(normalizeVnText('Đà Nẵng'), 'da nang');
    assert.equal(findBuiltInLocation('ha noi')?.name, 'Hà Nội');
    assert.equal(findBuiltInLocation('sai gon')?.name, 'TP. Hồ Chí Minh');
    assert.equal(findBuiltInLocation('thành phố Hồ Chí Minh')?.name, 'TP. Hồ Chí Minh');
    assert.equal(findBuiltInLocation('thành phố Hải Phòng')?.name, 'Hải Phòng');
    assert.equal(findBuiltInLocation('Đà Lạt')?.name, 'Đà Lạt (Lâm Đồng)');
    assert.equal(findBuiltInLocation('vung tau')?.name, 'Vũng Tàu (Bà Rịa - Vũng Tàu)');
  });
});

describe('haversineDistanceKm & offline estimation', () => {
  it('computes realistic Vietnam road estimates when offline', () => {
    const hn = findBuiltInLocation('Hà Nội');
    const hp = findBuiltInLocation('Hải Phòng');
    const straight = haversineDistanceKm(hn, hp);
    assert.ok(straight > 80 && straight < 110);

    const est = estimateOfflineRoadRoute(hn, hp);
    assert.equal(est.source, 'estimated');
    assert.ok(est.distanceKm > 100 && est.distanceKm < 135);
    assert.ok(est.durationMinutes >= 90);
    assert.equal(formatDurationVi(135), '2 giờ 15 phút');
    assert.equal(formatDurationVi(45), '45 phút');
  });
});

describe('calculateRouteDistance', () => {
  it('uses OSRM road distance and Nominatim geocoding when available', async () => {
    const mockFetch = async (url) => {
      if (url.includes('nominatim.openstreetmap.org')) {
        return {
          ok: true,
          json: async () => [{ lat: '21.0369', lon: '105.7826', display_name: 'Cầu Giấy, Hà Nội, Việt Nam' }]
        };
      }
      if (url.includes('router.project-osrm.org')) {
        return {
          ok: true,
          json: async () => ({
            code: 'Ok',
            routes: [{ distance: 124500, duration: 5400 }]
          })
        };
      }
      throw new Error('Unexpected URL');
    };

    const route = await calculateRouteDistance('Cầu Giấy, Hà Nội', 'Hải Phòng', { fetchImpl: mockFetch });
    assert.equal(route.origin.source, 'nominatim');
    assert.equal(route.origin.name, 'Cầu Giấy, Hà Nội');
    assert.equal(route.destination.name, 'Hải Phòng');
    assert.equal(route.distanceKm, 124.5);
    assert.equal(route.durationMinutes, 90);
    assert.equal(route.source, 'osrm');
  });

  it('falls back to offline road estimate if OSRM fails', async () => {
    const failingFetch = async () => {
      throw new Error('Network offline');
    };

    const route = await calculateRouteDistance('Sài Gòn', 'Vũng Tàu', { fetchImpl: failingFetch });
    assert.equal(route.source, 'estimated');
    assert.ok(route.distanceKm > 60 && route.distanceKm < 110);
  });

  it('rejects empty inputs or identical locations', async () => {
    await assert.rejects(() => calculateRouteDistance('', 'Hải Phòng'), /nhập cả điểm/);
    await assert.rejects(() => resolveLocation('   '), /nhập tên/);
    await assert.rejects(
      () => calculateRouteDistance('Hà Nội', 'hn', { fetchImpl: null }),
      /trùng nhau/
    );
  });

  it('reroutes inside Vietnam when direct OSRM path crosses Laos/Cambodia', async () => {
    const laosCoords = [
      [105.85, 21.03],
      [105.17, 17.47], // Laos
      [106.07, 13.62], // Cambodia
      [106.7, 10.78]
    ];
    const domesticCoords = [
      [105.85, 21.03],
      [107.59, 16.46],
      [108.0, 13.98],
      [106.7, 10.78]
    ];
    assert.equal(routeLeavesVietnamCorridor(laosCoords), true);
    assert.equal(routeLeavesVietnamCorridor(domesticCoords), false);

    const mockFetch = async (url) => {
      if (url.includes('107.5909,16.4637')) {
        return {
          ok: true,
          json: async () => ({
            code: 'Ok',
            routes: [{ distance: 1617300, duration: 77400, geometry: { coordinates: domesticCoords } }]
          })
        };
      }
      if (url.includes('108.2022,16.0544')) {
        return {
          ok: true,
          json: async () => ({
            code: 'Ok',
            routes: [{ distance: 1697200, duration: 78480, geometry: { coordinates: domesticCoords } }]
          })
        };
      }
      return {
        ok: true,
        json: async () => ({
          code: 'Ok',
          routes: [{ distance: 1494600, duration: 68100, geometry: { coordinates: laosCoords } }]
        })
      };
    };

    const route = await calculateRouteDistance('Hà Nội', 'TP. Hồ Chí Minh', { fetchImpl: mockFetch });
    assert.equal(route.distanceKm, 1617.3);
    assert.equal(route.source, 'osrm');
    assert.match(route.sourceLabel, /nội địa/);
  });
});
