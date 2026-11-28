import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Simple JSON file store for saved trip calculations.
 */
export class TripStore {
  constructor(filePath) {
    this.filePath = filePath;
  }

  async listTrips() {
    try {
      const raw = await readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async saveAll(trips) {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(trips, null, 2), 'utf8');
  }

  async addTrip(payload) {
    const trips = await this.listTrips();
    const record = {
      id: crypto.randomUUID(),
      label: String(payload.label || 'Chuyến đi mới').trim().slice(0, 120),
      createdAt: new Date().toISOString(),
      input: payload.input,
      result: payload.result
    };
    const next = [record, ...trips].slice(0, 50);
    await this.saveAll(next);
    return record;
  }

  async deleteTrip(id) {
    const trips = await this.listTrips();
    const next = trips.filter((t) => t.id !== id);
    if (next.length === trips.length) {
      return false;
    }
    await this.saveAll(next);
    return true;
  }
}
