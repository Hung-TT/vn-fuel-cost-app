import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FuelPriceService } from '../src/services/fuel-price-service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT_DIR, 'public', 'prices.json');
const CACHE_PATH = path.join(ROOT_DIR, 'data', 'price-cache.json');

const service = new FuelPriceService({
  cacheFilePath: CACHE_PATH
});

const snapshot = await service.getPrices({ refresh: true });
await writeFile(OUTPUT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
console.log(
  `Updated public/prices.json (status=${snapshot.status}, source=${snapshot.source}, items=${snapshot.items?.length ?? 0})`
);
