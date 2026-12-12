import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(__dirname, '../data');
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(DATA_DIR, 'dhanyatrack.db');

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
      name TEXT NOT NULL DEFAULT '',
      village TEXT NOT NULL DEFAULT '',
      rawArea REAL NOT NULL,
      areaUnit TEXT NOT NULL CHECK (areaUnit IN ('Acres', 'Cents')),
      areaInAcres REAL NOT NULL,
      soilType TEXT NOT NULL DEFAULT '',
      irrigationSource TEXT NOT NULL DEFAULT '',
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
      paddyCondition TEXT NOT NULL DEFAULT '' CHECK (paddyCondition IN ('', 'Raw Paddy', 'Dry Paddy')),
      yieldAmount REAL NOT NULL,
      yieldUnit TEXT NOT NULL CHECK (yieldUnit IN ('Bags (75kg)', 'Quintals')),
      inputCost REAL NOT NULL DEFAULT 0,
      sellingPrice REAL NOT NULL DEFAULT 0,
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (plotId) REFERENCES plots(id) ON DELETE CASCADE,
      UNIQUE (plotId, year, season, cropVariety)
    );
  `);

  // Non-destructive column & value migrations for existing databases
  const harvestCols = db.prepare('PRAGMA table_info(harvests)').all();
  if (!harvestCols.some((c) => c.name === 'paddyCondition')) {
    db.exec(`ALTER TABLE harvests ADD COLUMN paddyCondition TEXT NOT NULL DEFAULT '';`);
  }
  db.exec(`UPDATE harvests SET paddyCondition = 'Dry Paddy' WHERE paddyCondition = 'Wet Paddy';`);
  db.exec(`UPDATE harvests SET paddyCondition = '' WHERE LOWER(cropVariety) NOT LIKE '%paddy%' AND paddyCondition != '';`);

  return db;
}
