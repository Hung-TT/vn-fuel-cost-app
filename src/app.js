import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROVINCE_ZONES, ROUTE_PRESETS, VEHICLE_PRESETS } from './data/vietnam-metadata.js';
import { FuelPriceService } from './services/fuel-price-service.js';
import { calculateTripCost } from './services/calculator.js';
import { TripStore } from './services/trip-store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PUBLIC_DIR = path.resolve(__dirname, '../public');
const DEFAULT_DATA_DIR = path.resolve(__dirname, '../data');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > 256 * 1024) {
      throw new Error('Dữ liệu gửi lên quá lớn.');
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Dữ liệu JSON không hợp lệ.');
  }
}

async function serveStaticFile(reqPath, publicDir, res) {
  const relativePath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const resolved = path.resolve(publicDir, relativePath);
  if (!resolved.startsWith(path.resolve(publicDir))) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  try {
    const content = await readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream'
    });
    res.end(content);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
}

/**
 * Creates the HTTP request handler with configurable services for production and testing.
 */
export function createAppHandler({
  publicDir = DEFAULT_PUBLIC_DIR,
  dataDir = DEFAULT_DATA_DIR,
  fuelPriceService,
  tripStore
} = {}) {
  const prices =
    fuelPriceService ||
    new FuelPriceService({
      cacheFilePath: path.join(dataDir, 'price-cache.json')
    });
  const trips = tripStore || new TripStore(path.join(dataDir, 'trips.json'));

  return async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    try {
      if (pathname === '/api/health' && method === 'GET') {
        return sendJson(res, 200, { ok: true, service: 'vn-fuel-cost-app', timestamp: new Date().toISOString() });
      }

      if (pathname === '/api/fuel-prices' && method === 'GET') {
        const refresh = url.searchParams.get('refresh') === '1' || url.searchParams.get('refresh') === 'true';
        const snapshot = await prices.getPrices({ refresh });
        return sendJson(res, 200, snapshot);
      }

      if (pathname === '/api/metadata' && method === 'GET') {
        return sendJson(res, 200, {
          provinces: PROVINCE_ZONES,
          vehicles: VEHICLE_PRESETS,
          routes: ROUTE_PRESETS
        });
      }

      if (pathname === '/api/calculate' && method === 'POST') {
        const body = await readJsonBody(req);
        const snapshot = await prices.getPrices({ refresh: false });
        const calculation = calculateTripCost(body, snapshot);
        return sendJson(res, 200, calculation);
      }

      if (pathname === '/api/trips' && method === 'GET') {
        const items = await trips.listTrips();
        return sendJson(res, 200, { items });
      }

      if (pathname === '/api/trips' && method === 'POST') {
        const body = await readJsonBody(req);
        const snapshot = await prices.getPrices({ refresh: false });
        const calculation = calculateTripCost(body, snapshot);
        const created = await trips.addTrip({
          label: body.label || `${calculation.result.totalDistanceKm} km (${calculation.input.priceSourceLabel})`,
          input: calculation.input,
          result: calculation.result
        });
        return sendJson(res, 201, created);
      }

      if (pathname.startsWith('/api/trips/') && method === 'DELETE') {
        const id = decodeURIComponent(pathname.slice('/api/trips/'.length));
        const deleted = await trips.deleteTrip(id);
        if (!deleted) {
          return sendJson(res, 404, { error: 'Không tìm thấy chuyến đi cần xóa.' });
        }
        return sendJson(res, 200, { ok: true, id });
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'API endpoint không tồn tại.' });
      }

      return await serveStaticFile(pathname, publicDir, res);
    } catch (err) {
      const status = err.message && !err.message.includes('ENOENT') ? 400 : 500;
      return sendJson(res, status, { error: err.message || 'Lỗi máy chủ nội bộ.' });
    }
  };
}

/**
 * Creates the HTTP server instance wrapping createAppHandler.
 */
export function createAppServer(options = {}) {
  return http.createServer(createAppHandler(options));
}
