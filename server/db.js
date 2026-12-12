import { createClient } from '@libsql/client';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(__dirname, '../data');
const DEFAULT_DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(DATA_DIR, 'dhanyatrack.db');

export function computeAreaInAcres(rawArea, areaUnit) {
  const num = Number(rawArea);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Area must be a positive number');
  }
  return areaUnit === 'Cents' ? Number((num / 100).toFixed(4)) : Number(num.toFixed(4));
}

function resolveClientConfig(target) {
  if (target === ':memory:') {
    return { url: ':memory:', isRemote: false };
  }

  if (typeof target === 'string' && target.trim()) {
    const trimmed = target.trim();
    if (/^(libsql|https?):\/\//i.test(trimmed)) {
      return {
        url: trimmed,
        authToken: process.env.TURSO_AUTH_TOKEN || undefined,
        isRemote: true,
      };
    }
    const resolved = path.resolve(trimmed);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    return { url: pathToFileURL(resolved).href, isRemote: false };
  }

  const remoteUrl = String(process.env.TURSO_DATABASE_URL || '').trim();
  if (remoteUrl) {
    return {
      url: remoteUrl,
      authToken: String(process.env.TURSO_AUTH_TOKEN || '').trim() || undefined,
      isRemote: /^(libsql|https?):\/\//i.test(remoteUrl),
    };
  }

  fs.mkdirSync(path.dirname(DEFAULT_DB_PATH), { recursive: true });
  return { url: pathToFileURL(DEFAULT_DB_PATH).href, isRemote: false };
}

function normalizeRow(row) {
  if (!row) return null;
  const plain = {};
  for (const key of Object.keys(row)) {
    const val = row[key];
    plain[key] = typeof val === 'bigint' ? Number(val) : val;
  }
  return plain;
}

export function initDatabase(target) {
  const { url, authToken, isRemote } = resolveClientConfig(target);
  const client = createClient(authToken ? { url, authToken } : { url });

  let readyPromise = null;

  async function ensureReady() {
    if (!readyPromise) {
      readyPromise = (async () => {
        if (!isRemote) {
          await client.execute('PRAGMA journal_mode = WAL;');
        }
        await client.execute('PRAGMA foreign_keys = ON;');

        await client.execute(`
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
          )
        `);

        await client.execute(`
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
          )
        `);

        // Non-destructive column & value migrations for existing databases
        const colsRes = await client.execute('PRAGMA table_info(harvests)');
        const hasPaddyCondition = colsRes.rows.some((c) => c.name === 'paddyCondition');
        if (!hasPaddyCondition) {
          await client.execute(
            `ALTER TABLE harvests ADD COLUMN paddyCondition TEXT NOT NULL DEFAULT ''`
          );
        }
        await client.execute(
          `UPDATE harvests SET paddyCondition = 'Dry Paddy' WHERE paddyCondition = 'Wet Paddy'`
        );
        await client.execute(
          `UPDATE harvests SET paddyCondition = '' WHERE LOWER(cropVariety) NOT LIKE '%paddy%' AND paddyCondition != ''`
        );
      })().catch((err) => {
        readyPromise = null;
        throw err;
      });
    }
    return readyPromise;
  }

  return {
    isRemote,
    client,
    ensureReady,

    async all(sql, args = []) {
      await ensureReady();
      const res = await client.execute({ sql, args });
      return res.rows.map(normalizeRow);
    },

    async get(sql, args = []) {
      await ensureReady();
      const res = await client.execute({ sql, args });
      return res.rows.length > 0 ? normalizeRow(res.rows[0]) : undefined;
    },

    async run(sql, args = []) {
      await ensureReady();
      const res = await client.execute({ sql, args });
      return {
        changes: Number(res.rowsAffected ?? 0),
        lastInsertRowid: res.lastInsertRowid !== undefined ? Number(res.lastInsertRowid) : 0,
      };
    },

    async batch(statements) {
      await ensureReady();
      return client.batch(statements, 'write');
    },

    async close() {
      client.close();
    },
  };
}
