import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../data');
const DB_PATH = path.join(DATA_DIR, 'dhanyatrack.db');

export function computeAreaInAcres(rawArea, areaUnit) {
  const num = Number(rawArea);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Area must be a positive number');
  }
  return areaUnit === 'Cents' ? Number((num / 100).toFixed(4)) : Number(num.toFixed(4));
}

export function initDatabase(dbPath = DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS plots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      village TEXT NOT NULL,
      rawArea REAL NOT NULL,
      areaUnit TEXT NOT NULL CHECK (areaUnit IN ('Acres', 'Cents')),
      areaInAcres REAL NOT NULL,
      soilType TEXT NOT NULL DEFAULT 'Alluvial Clay Loam',
      irrigationSource TEXT NOT NULL DEFAULT 'Canal Irrigation',
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS harvests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plotId INTEGER NOT NULL,
      year INTEGER NOT NULL,
      season TEXT NOT NULL CHECK (season IN ('Sarva', 'Dalva')),
      cropVariety TEXT NOT NULL COLLATE NOCASE,
      yieldAmount REAL NOT NULL,
      yieldUnit TEXT NOT NULL CHECK (yieldUnit IN ('Bags (75kg)', 'Quintals')),
      inputCost REAL NOT NULL,
      sellingPrice REAL NOT NULL,
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (plotId) REFERENCES plots(id) ON DELETE CASCADE,
      UNIQUE (plotId, year, season, cropVariety)
    );
  `);

  return db;
}
