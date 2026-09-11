import { existsSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const dbPath = path.join(root, 'data.json');
export const emptyDb = () => ({ farmers: [], centers: [
  { id: 1, code: 'NND', name: 'APMC Nanded', stations: 6, operating_minutes: 480, avg_min_per_farmer: 16, avg_quintals_per_farmer: 15 },
  { id: 2, code: 'PRB', name: 'APMC Parbhani', stations: 5, operating_minutes: 480, avg_min_per_farmer: 18, avg_quintals_per_farmer: 15 }
], bookings: [], status_log: [], notifications_log: [], next: { farmer: 1, booking: 1, log: 1, notification: 1 } });

export function load() {
  if (!existsSync(dbPath)) save(emptyDb());
  return JSON.parse(readFileSync(dbPath, 'utf8'));
}
export function save(db) { writeFileSync(dbPath, JSON.stringify(db, null, 2)); return db; }
export function now() { return new Date().toISOString(); }
export default { load, save, now, dbPath, emptyDb };
