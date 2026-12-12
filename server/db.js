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
      name TEXT NOT NULL UNIQUE,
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
      cropVariety TEXT NOT NULL,
      yieldAmount REAL NOT NULL,
      yieldUnit TEXT NOT NULL CHECK (yieldUnit IN ('Bags (75kg)', 'Quintals')),
      inputCost REAL NOT NULL,
      sellingPrice REAL NOT NULL,
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (plotId) REFERENCES plots(id) ON DELETE CASCADE
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS count FROM plots').get();
  if (countRow.count === 0) {
    seedInitialData(db);
  }

  return db;
}

export function seedInitialData(db) {
  const insertPlot = db.prepare(`
    INSERT INTO plots (name, village, rawArea, areaUnit, areaInAcres, soilType, irrigationSource, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const p1 = insertPlot.run(
    'Edulamaddali',
    'Edulamaddali',
    80,
    'Cents',
    0.80,
    'Delta Alluvial Clay Loam',
    'Krishna Western Canal',
    'High water-retention delta silt; excels in Sarva BPT 5204 & Dalva MTU 1010.'
  );
  const p2 = insertPlot.run(
    'Bushanagulla',
    'Bushanagulla',
    1,
    'Acres',
    1.00,
    'Fertile Black Loam',
    'Canal + Filter Point Bore',
    'Full 1-acre block with reliable supplemental borewell for Dalva summer crop.'
  );

  const edulamaddaliId = Number(p1.lastInsertRowid);
  const bushanagullaId = Number(p2.lastInsertRowid);

  // Realistic Andhra Pradesh Krishna/Godavari delta paddy yields (26-36 Bags/Acre)
  // Notice: Edulamaddali (0.80 Acres) often has slightly lower raw bag count than Bushanagulla (1.00 Acre),
  // yet higher normalized Bags/Acre productivity!
  const seedHarvests = [
    // 2022
    { plotId: edulamaddaliId, year: 2022, season: 'Sarva', cropVariety: 'Paddy - BPT 5204', yieldAmount: 22.8, yieldUnit: 'Bags (75kg)', inputCost: 19500, sellingPrice: 1580, notes: 'Steady monsoon; timely top dressing.' },
    { plotId: bushanagullaId, year: 2022, season: 'Sarva', cropVariety: 'Paddy - MTU 7029 (Swarna)', yieldAmount: 27.0, yieldUnit: 'Bags (75kg)', inputCost: 23800, sellingPrice: 1540, notes: 'Slight lodging near bunds during October rains.' },
    { plotId: edulamaddaliId, year: 2022, season: 'Dalva', cropVariety: 'Paddy - MTU 1010', yieldAmount: 24.4, yieldUnit: 'Bags (75kg)', inputCost: 20400, sellingPrice: 1620, notes: 'Good sunshine; zero BPH pest pressure.' },
    { plotId: bushanagullaId, year: 2022, season: 'Dalva', cropVariety: 'Paddy - MTU 1010', yieldAmount: 28.5, yieldUnit: 'Bags (75kg)', inputCost: 24900, sellingPrice: 1620, notes: 'Extra irrigation cycle in March.' },

    // 2023
    { plotId: edulamaddaliId, year: 2023, season: 'Sarva', cropVariety: 'Paddy - BPT 5204', yieldAmount: 24.0, yieldUnit: 'Bags (75kg)', inputCost: 20800, sellingPrice: 1680, notes: '30.0 bags/acre normalized; strong tillering.' },
    { plotId: bushanagullaId, year: 2023, season: 'Sarva', cropVariety: 'Paddy - BPT 5204', yieldAmount: 28.0, yieldUnit: 'Bags (75kg)', inputCost: 25600, sellingPrice: 1670, notes: 'Higher raw bags, 28.0 bags/acre normalized.' },
    { plotId: edulamaddaliId, year: 2023, season: 'Dalva', cropVariety: 'Paddy - MTU 1121', yieldAmount: 25.6, yieldUnit: 'Bags (75kg)', inputCost: 21500, sellingPrice: 1710, notes: '32.0 bags/acre normalized with zinc sulfate basal dose.' },
    { plotId: bushanagullaId, year: 2023, season: 'Dalva', cropVariety: 'Paddy - MTU 1010', yieldAmount: 29.5, yieldUnit: 'Bags (75kg)', inputCost: 26200, sellingPrice: 1690, notes: 'Uniform grain filling across plot.' },

    // 2024
    { plotId: edulamaddaliId, year: 2024, season: 'Sarva', cropVariety: 'Paddy - BPT 5204', yieldAmount: 25.2, yieldUnit: 'Bags (75kg)', inputCost: 21600, sellingPrice: 1760, notes: '31.5 bags/acre normalized; green manure incorporation.' },
    { plotId: bushanagullaId, year: 2024, season: 'Sarva', cropVariety: 'Paddy - MTU 7029 (Swarna)', yieldAmount: 29.0, yieldUnit: 'Bags (75kg)', inputCost: 26400, sellingPrice: 1740, notes: '29.0 bags/acre normalized; mild sheath blight controlled.' },
    { plotId: edulamaddaliId, year: 2024, season: 'Dalva', cropVariety: 'Paddy - MTU 1121', yieldAmount: 26.8, yieldUnit: 'Bags (75kg)', inputCost: 22200, sellingPrice: 1800, notes: '33.5 bags/acre normalized; direct drum-seeder trial.' },
    { plotId: bushanagullaId, year: 2024, season: 'Dalva', cropVariety: 'Paddy - MTU 1121', yieldAmount: 31.2, yieldUnit: 'Bags (75kg)', inputCost: 27200, sellingPrice: 1790, notes: 'Strong summer output with drip/alternate wetting.' },

    // 2025
    { plotId: edulamaddaliId, year: 2025, season: 'Sarva', cropVariety: 'Paddy - BPT 5204', yieldAmount: 26.4, yieldUnit: 'Bags (75kg)', inputCost: 22400, sellingPrice: 1840, notes: '33.0 bags/acre normalized; MSP bonus realized.' },
    { plotId: bushanagullaId, year: 2025, season: 'Sarva', cropVariety: 'Paddy - BPT 5204', yieldAmount: 30.8, yieldUnit: 'Bags (75kg)', inputCost: 27400, sellingPrice: 1840, notes: '30.8 bags/acre normalized; laser land leveling helped.' },
    { plotId: edulamaddaliId, year: 2025, season: 'Dalva', cropVariety: 'Paddy - MTU 1010', yieldAmount: 20.4, yieldUnit: 'Quintals', inputCost: 22900, sellingPrice: 2480, notes: '20.4 Quintals (= 27.2 bags raw, 34.0 bags/acre!).' },
    { plotId: bushanagullaId, year: 2025, season: 'Dalva', cropVariety: 'Paddy - MTU 1121', yieldAmount: 32.5, yieldUnit: 'Bags (75kg)', inputCost: 28100, sellingPrice: 1860, notes: '32.5 bags/acre; clean threshing with low moisture.' },

    // 2026
    { plotId: edulamaddaliId, year: 2026, season: 'Sarva', cropVariety: 'Paddy - BPT 5204', yieldAmount: 27.6, yieldUnit: 'Bags (75kg)', inputCost: 23200, sellingPrice: 1920, notes: '34.5 bags/acre normalized; best Sarva harvest yet.' },
    { plotId: bushanagullaId, year: 2026, season: 'Sarva', cropVariety: 'Paddy - RNR 15048', yieldAmount: 31.8, yieldUnit: 'Bags (75kg)', inputCost: 28200, sellingPrice: 1910, notes: 'Fine grain variety fetched premium mill rate.' },
    { plotId: edulamaddaliId, year: 2026, season: 'Dalva', cropVariety: 'Paddy - MTU 1121', yieldAmount: 28.4, yieldUnit: 'Bags (75kg)', inputCost: 23600, sellingPrice: 1950, notes: '35.5 bags/acre normalized; peak plot productivity!' },
    { plotId: bushanagullaId, year: 2026, season: 'Dalva', cropVariety: 'Paddy - MTU 1121', yieldAmount: 33.6, yieldUnit: 'Bags (75kg)', inputCost: 28800, sellingPrice: 1940, notes: '33.6 bags/acre normalized; high net margin.' }
  ];

  const insertHarvest = db.prepare(`
    INSERT INTO harvests (plotId, year, season, cropVariety, yieldAmount, yieldUnit, inputCost, sellingPrice, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const h of seedHarvests) {
    insertHarvest.run(
      h.plotId,
      h.year,
      h.season,
      h.cropVariety,
      h.yieldAmount,
      h.yieldUnit,
      h.inputCost,
      h.sellingPrice,
      h.notes
    );
  }
}
