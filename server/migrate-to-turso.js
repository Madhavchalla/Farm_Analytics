import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './db.js';
import { loadLocalEnvFile } from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

loadLocalEnvFile();

const localDbPath = path.resolve(__dirname, '../data/dhanyatrack.db');
const tursoUrl = String(process.env.TURSO_DATABASE_URL || '').trim();
const tursoToken = String(process.env.TURSO_AUTH_TOKEN || '').trim();

if (!tursoUrl || !tursoToken) {
  console.error('Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in environment / .env');
  process.exit(1);
}

const localDb = initDatabase(localDbPath);
const remoteDb = initDatabase(tursoUrl);

try {
  const localPlots = await localDb.all('SELECT * FROM plots ORDER BY id ASC');
  const localHarvests = await localDb.all('SELECT * FROM harvests ORDER BY id ASC');

  const existingRemotePlots = await remoteDb.all('SELECT id FROM plots LIMIT 1');
  if (existingRemotePlots.length > 0) {
    console.log('Turso database already contains plots. Skipping overwrite to keep cloud data safe.');
    process.exit(0);
  }

  for (const p of localPlots) {
    await remoteDb.run(
      `INSERT INTO plots (id, name, village, rawArea, areaUnit, areaInAcres, soilType, irrigationSource, notes, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id,
        p.name,
        p.village,
        p.rawArea,
        p.areaUnit,
        p.areaInAcres,
        p.soilType || '',
        p.irrigationSource || '',
        p.notes || '',
        p.createdAt,
        p.updatedAt,
      ]
    );
  }

  for (const h of localHarvests) {
    await remoteDb.run(
      `INSERT INTO harvests (id, plotId, year, season, cropVariety, paddyCondition, yieldAmount, yieldUnit, inputCost, sellingPrice, notes, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        h.id,
        h.plotId,
        h.year,
        h.season,
        h.cropVariety,
        h.paddyCondition || '',
        h.yieldAmount,
        h.yieldUnit,
        h.inputCost ?? 0,
        h.sellingPrice ?? 0,
        h.notes || '',
        h.createdAt,
        h.updatedAt,
      ]
    );
  }

  console.log(`Successfully migrated ${localPlots.length} plots and ${localHarvests.length} harvests to Turso.`);
} finally {
  await localDb.close();
  await remoteDb.close();
}
