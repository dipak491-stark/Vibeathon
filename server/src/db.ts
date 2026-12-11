import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'tableflow.db');
export const db = new DatabaseSync(dbPath);

export function initSchema(): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS restaurant_tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      number TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      capacity INTEGER NOT NULL CHECK (capacity >= 1 AND capacity <= 20),
      zone TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available',
      current_party TEXT,
      seated_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      guest_name TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      guest_email TEXT NOT NULL DEFAULT '',
      party_size INTEGER NOT NULL CHECK (party_size >= 1 AND party_size <= 20),
      date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 90,
      table_id INTEGER REFERENCES restaurant_tables(id) ON DELETE SET NULL,
      zone_preference TEXT NOT NULL DEFAULT 'Any',
      status TEXT NOT NULL DEFAULT 'confirmed',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS waitlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guest_name TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      party_size INTEGER NOT NULL CHECK (party_size >= 1 AND party_size <= 20),
      zone_preference TEXT NOT NULL DEFAULT 'Any',
      estimated_wait_mins INTEGER NOT NULL DEFAULT 15,
      status TEXT NOT NULL DEFAULT 'waiting',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);
}
