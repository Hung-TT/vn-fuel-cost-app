import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createAppHandler } from '../../src/app.js';
import { FuelPriceService } from '../../src/services/fuel-price-service.js';

async function invoke(handler, method, url, body) {
  const payload = body !== undefined ? Buffer.from(JSON.stringify(body), 'utf8') : null;
  const req = payload ? Readable.from([payload]) : Readable.from([]);
  req.method = method;
  req.url = url;
  req.headers = payload ? { 'content-type': 'application/json' } : {};

  let statusCode = 200;
  let headers = {};
  let rawBody = '';

  const res = {
    writeHead(code, hdrs = {}) {
      statusCode = code;
      headers = hdrs;
    },
    end(chunk = '') {
      rawBody += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
    }
  };

  await handler(req, res);
  const contentType = headers['Content-Type'] || '';
  return {
    status: statusCode,
    headers,
    text: rawBody,
    json: contentType.includes('application/json') ? JSON.parse(rawBody) : null
  };
}

describe('HTTP API integration', () => {
  let tempDir;
  let handler;

  before(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'vn-fuel-test-'));
    const mockFetch = async (url) => {
      if (url.includes('giaxanghomnay.com')) {
        return {
          ok: true,
          text: async () => `
            <p>15h00 ngày 26/11/2026</p>
            <table class="table-petro">
              <tbody>
                <tr><td>Xăng E5 RON 92 Mức 2</td><td>0</td><td>-180</td><td>18,390</td><td>18,750</td></tr>
                <tr><td>Xăng E10 RON 95 Mức 5</td><td>0</td><td>-50</td><td>21,050</td><td>21,470</td></tr>
                <tr><td>Xăng E10 RON 95 Mức 3</td><td>0</td><td>-50</td><td>19,050</td><td>19,430</td></tr>
                <tr><td>DO 0,05S Mức 2</td><td>0</td><td>0</td><td>24,960</td><td>25,450</td></tr>
                <tr><td>Dầu hỏa 2-K</td><td>0</td><td>-1,560</td><td>24,290</td><td>24,770</td></tr>
              </tbody>
            </table>
          `
        };
      }
      throw new Error('Unexpected URL');
    };

    const fuelPriceService = new FuelPriceService({
      cacheFilePath: path.join(tempDir, 'price-cache.json'),
      fetchImpl: mockFetch
    });

    handler = createAppHandler({
      dataDir: tempDir,
      fuelPriceService
    });
  });

  after(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('GET /api/fuel-prices returns live normalized prices and serves cache next', async () => {
    const res1 = await invoke(handler, 'GET', '/api/fuel-prices');
    assert.equal(res1.status, 200);
    assert.equal(res1.json.status, 'live');
    assert.equal(res1.json.items.length, 5);

    const res2 = await invoke(handler, 'GET', '/api/fuel-prices');
    assert.equal(res2.status, 200);
    assert.equal(res2.json.status, 'cached');
  });

  it('GET /api/metadata returns 63 Vietnam provinces and presets', async () => {
    const res = await invoke(handler, 'GET', '/api/metadata');
    assert.equal(res.status, 200);
    assert.equal(res.json.provinces.length, 63);
    assert.ok(res.json.vehicles.length >= 6);
    assert.ok(res.json.routes.length >= 5);
  });

  it('POST /api/calculate computes trip costs and validates errors', async () => {
    const okRes = await invoke(handler, 'POST', '/api/calculate', {
      distanceKm: 100,
      consumptionValue: 6,
      consumptionMode: 'l_per_100km',
      fuelId: 'ron95-iii',
      zone: 1
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.json.result.fuelCostVnd, 114300);

    const badRes = await invoke(handler, 'POST', '/api/calculate', {
      distanceKm: -5,
      consumptionValue: 5
    });
    assert.equal(badRes.status, 400);
    assert.match(badRes.json.error, /Quãng đường/);
  });

  it('POST/GET/DELETE /api/trips persists and deletes trip history', async () => {
    const createRes = await invoke(handler, 'POST', '/api/trips', {
      label: 'Hà Nội – Hải Phòng',
      distanceKm: 120,
      consumptionValue: 6.3,
      consumptionMode: 'l_per_100km',
      fuelId: 'ron95-iii',
      zone: 1
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.json.label, 'Hà Nội – Hải Phòng');

    const listRes = await invoke(handler, 'GET', '/api/trips');
    assert.equal(listRes.json.items.length, 1);

    const delRes = await invoke(handler, 'DELETE', `/api/trips/${createRes.json.id}`);
    assert.equal(delRes.status, 200);

    const listAfter = await invoke(handler, 'GET', '/api/trips');
    assert.equal(listAfter.json.items.length, 0);
  });

  it('GET / serves the Vietnamese frontend HTML and PWA assets', async () => {
    const res = await invoke(handler, 'GET', '/');
    assert.equal(res.status, 200);
    assert.match(res.text, /Xăng Việt/);
    assert.match(res.text, /manifest\.webmanifest/);

    const manifestRes = await invoke(handler, 'GET', '/manifest.webmanifest');
    assert.equal(manifestRes.status, 200);
    assert.match(manifestRes.headers['Content-Type'], /application\/manifest\+json/);

    const swRes = await invoke(handler, 'GET', '/sw.js');
    assert.equal(swRes.status, 200);

    const calcModuleRes = await invoke(handler, 'GET', '/shared/calculator.js');
    assert.equal(calcModuleRes.status, 200);

    const routeModuleRes = await invoke(handler, 'GET', '/shared/route-service.js');
    assert.equal(routeModuleRes.status, 200);
  });
});
