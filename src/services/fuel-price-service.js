import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { FALLBACK_PRICE_SNAPSHOT } from '../data/vietnam-metadata.js';
import { parseGiaxanghomnayHtml, parseWebgiaHtml } from './fuel-parser.js';

const DEFAULT_CACHE_TTL_MS = 30 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

const LIVE_SOURCES = [
  {
    name: 'giaxanghomnay.com',
    url: 'https://giaxanghomnay.com/',
    parse: parseGiaxanghomnayHtml
  },
  {
    name: 'webgia.com',
    url: 'https://webgia.com/gia-xang-dau/petrolimex/',
    parse: parseWebgiaHtml
  }
];

async function fetchTextWithTimeout(url, fetchImpl, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) XangVietApp/1.0',
        Accept: 'text/html,application/xhtml+xml'
      }
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Provides Vietnam fuel prices with live scraping, TTL disk/memory caching,
 * and verified fallback snapshot resilience.
 */
export class FuelPriceService {
  constructor({
    cacheFilePath,
    ttlMs = DEFAULT_CACHE_TTL_MS,
    fetchImpl = globalThis.fetch
  } = {}) {
    this.cacheFilePath = cacheFilePath;
    this.ttlMs = ttlMs;
    this.fetchImpl = fetchImpl;
    this.memoryCache = null;
  }

  async readDiskCache() {
    if (!this.cacheFilePath) return null;
    try {
      const raw = await readFile(this.cacheFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items) && parsed.items.length >= 4) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  async writeDiskCache(snapshot) {
    if (!this.cacheFilePath) return;
    try {
      await mkdir(path.dirname(this.cacheFilePath), { recursive: true });
      await writeFile(this.cacheFilePath, JSON.stringify(snapshot, null, 2), 'utf8');
    } catch {
      // Cache persistence failure should never break live responses.
    }
  }

  isFresh(snapshot, nowMs = Date.now()) {
    if (!snapshot?.fetchedAt) return false;
    const age = nowMs - Date.parse(snapshot.fetchedAt);
    return Number.isFinite(age) && age >= 0 && age < this.ttlMs;
  }

  /**
   * Returns current Vietnam fuel price snapshot.
   * Priority: fresh cache (unless refresh=true) -> live sources -> stale cache -> fallback snapshot.
   */
  async getPrices({ refresh = false } = {}) {
    if (!this.memoryCache) {
      this.memoryCache = await this.readDiskCache();
    }

    if (!refresh && this.isFresh(this.memoryCache)) {
      return {
        ...this.memoryCache,
        status: 'cached'
      };
    }

    const errors = [];
    for (const source of LIVE_SOURCES) {
      try {
        const html = await fetchTextWithTimeout(source.url, this.fetchImpl, REQUEST_TIMEOUT_MS);
        const parsed = source.parse(html);
        const snapshot = {
          ...parsed,
          status: 'live',
          fetchedAt: new Date().toISOString()
        };
        this.memoryCache = snapshot;
        await this.writeDiskCache(snapshot);
        return snapshot;
      } catch (err) {
        errors.push(`${source.name}: ${err.message}`);
      }
    }

    if (this.memoryCache) {
      return {
        ...this.memoryCache,
        status: 'cached',
        warning: `Không thể kết nối nguồn trực tuyến (${errors.join('; ')}). Đang hiển thị giá từ bộ nhớ đệm gần nhất.`
      };
    }

    return {
      ...FALLBACK_PRICE_SNAPSHOT,
      warning: `Không thể kết nối nguồn trực tuyến (${errors.join('; ')}). Đang hiển thị bảng giá tham chiếu Petrolimex.`
    };
  }
}
