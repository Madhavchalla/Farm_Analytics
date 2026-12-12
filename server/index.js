import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDatabase, computeAreaInAcres } from './db.js';
import { createAuthMiddleware, loadLocalEnvFile } from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

loadLocalEnvFile();

function isUniqueConstraintError(err) {
  const msg = String(err?.message || '');
  return msg.includes('UNIQUE') || err?.code === 'SQLITE_CONSTRAINT_UNIQUE';
}

export function createApp(dbTarget, options = {}) {
  const app = express();
  const db = initDatabase(dbTarget);
  const auth = createAuthMiddleware(options.auth);

  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
    : null;

  app.set('trust proxy', 1);
  app.use(
    cors({
      origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : true,
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', async (req, res, next) => {
    try {
      const dbType = db.isRemote ? 'turso' : 'sqlite';
      const session = auth.getSession(req);
      if (!session) {
        return res.json({ ok: true, database: dbType, authenticated: false });
      }
      const plotRow = await db.get('SELECT COUNT(*) AS count FROM plots');
      const harvestRow = await db.get('SELECT COUNT(*) AS count FROM harvests');
      res.json({
        ok: true,
        database: dbType,
        authenticated: true,
        plots: Number(plotRow?.count ?? 0),
        harvests: Number(harvestRow?.count ?? 0),
      });
    } catch (err) {
      next(err);
    }
  });

  // --- AUTH ---
  app.get('/api/auth/me', auth.handleMe);
  app.post('/api/auth/login', auth.handleLogin);
  app.post('/api/auth/logout', auth.handleLogout);

  // Protect all farm data routes
  app.use('/api/plots', auth.requireAuth);
  app.use('/api/harvests', auth.requireAuth);

  // --- PLOTS CRUD ---
  app.get('/api/plots', async (_req, res, next) => {
    try {
      const plots = await db.all('SELECT * FROM plots ORDER BY id ASC');
      res.json(plots);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/plots', async (req, res) => {
    try {
      const { name, village, rawArea, areaUnit, soilType, irrigationSource, notes } = req.body;
      if (areaUnit !== 'Acres' && areaUnit !== 'Cents') {
        return res.status(400).json({ error: 'areaUnit must be Acres or Cents' });
      }
      const areaInAcres = computeAreaInAcres(rawArea, areaUnit);

      const info = await db.run(
        `INSERT INTO plots (name, village, rawArea, areaUnit, areaInAcres, soilType, irrigationSource, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(name ?? '').trim(),
          String(village ?? '').trim(),
          Number(rawArea),
          areaUnit,
          areaInAcres,
          String(soilType ?? '').trim(),
          String(irrigationSource ?? '').trim(),
          String(notes ?? '').trim(),
        ]
      );
      const created = await db.get('SELECT * FROM plots WHERE id = ?', [Number(info.lastInsertRowid)]);
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.put('/api/plots/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await db.get('SELECT * FROM plots WHERE id = ?', [id]);
      if (!existing) {
        return res.status(404).json({ error: 'Plot not found' });
      }

      const name = req.body.name !== undefined ? String(req.body.name).trim() : existing.name;
      const village = req.body.village !== undefined ? String(req.body.village).trim() : existing.village;
      const rawArea = req.body.rawArea !== undefined ? Number(req.body.rawArea) : existing.rawArea;
      const areaUnit = req.body.areaUnit !== undefined ? req.body.areaUnit : existing.areaUnit;
      if (areaUnit !== 'Acres' && areaUnit !== 'Cents') {
        return res.status(400).json({ error: 'areaUnit must be Acres or Cents' });
      }
      const areaInAcres = computeAreaInAcres(rawArea, areaUnit);

      await db.run(
        `UPDATE plots
         SET name = ?, village = ?, rawArea = ?, areaUnit = ?, areaInAcres = ?,
             soilType = ?, irrigationSource = ?, notes = ?, updatedAt = datetime('now')
         WHERE id = ?`,
        [
          name,
          village,
          rawArea,
          areaUnit,
          areaInAcres,
          req.body.soilType !== undefined ? String(req.body.soilType).trim() : existing.soilType,
          req.body.irrigationSource !== undefined ? String(req.body.irrigationSource).trim() : existing.irrigationSource,
          req.body.notes !== undefined ? String(req.body.notes).trim() : existing.notes,
          id,
        ]
      );

      const updated = await db.get('SELECT * FROM plots WHERE id = ?', [id]);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.delete('/api/plots/:id', auth.requireDeletePassword, async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const existing = await db.get('SELECT id FROM plots WHERE id = ?', [id]);
      if (!existing) {
        return res.status(404).json({ error: 'Plot not found' });
      }
      await db.batch([
        { sql: 'DELETE FROM harvests WHERE plotId = ?', args: [id] },
        { sql: 'DELETE FROM plots WHERE id = ?', args: [id] },
      ]);
      res.json({ deleted: true, id });
    } catch (err) {
      next(err);
    }
  });

  // --- HARVESTS CRUD ---
  app.get('/api/harvests', async (req, res, next) => {
    try {
      const { year, season, plotId } = req.query;
      const clauses = [];
      const params = [];

      if (year && year !== 'All') {
        clauses.push('h.year = ?');
        params.push(Number(year));
      }
      if (season && season !== 'All') {
        clauses.push('h.season = ?');
        params.push(String(season));
      }
      if (plotId && plotId !== 'All') {
        clauses.push('h.plotId = ?');
        params.push(Number(plotId));
      }

      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = await db.all(
        `SELECT h.*, COALESCE(NULLIF(p.name, ''), NULLIF(p.village, ''), 'Plot #' || p.id) AS plotName,
                p.village AS plotVillage, p.rawArea, p.areaUnit, p.areaInAcres
         FROM harvests h
         JOIN plots p ON p.id = h.plotId
         ${where}
         ORDER BY h.year DESC, CASE WHEN h.season = 'Dalva' THEN 0 ELSE 1 END ASC, h.id DESC`,
        params
      );

      res.json(rows);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/harvests', async (req, res) => {
    try {
      const { plotId, year, season, cropVariety, paddyCondition, yieldAmount, yieldUnit, inputCost, sellingPrice, notes } = req.body;
      const plot = await db.get('SELECT * FROM plots WHERE id = ?', [Number(plotId)]);
      if (!plot) {
        return res.status(400).json({ error: 'Valid plotId is required' });
      }
      const parsedYear = Number(year);
      if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
        return res.status(400).json({ error: 'Valid year (2000-2100) is required' });
      }
      if (season !== 'Sarva' && season !== 'Dalva') {
        return res.status(400).json({ error: 'Season must be Sarva or Dalva' });
      }
      const isPaddy = /paddy/i.test(String(cropVariety || ''));
      const rawCond = paddyCondition === undefined ? (isPaddy ? 'Raw Paddy' : '') : String(paddyCondition);
      const condition = isPaddy ? rawCond : '';
      if (condition !== '' && condition !== 'Raw Paddy' && condition !== 'Dry Paddy') {
        return res.status(400).json({ error: 'paddyCondition must be Raw Paddy or Dry Paddy' });
      }
      if (yieldUnit !== 'Bags (75kg)' && yieldUnit !== 'Quintals') {
        return res.status(400).json({ error: 'yieldUnit must be Bags (75kg) or Quintals' });
      }
      const yAmt = Number(yieldAmount);
      const cost = Number(inputCost);
      const price = Number(sellingPrice);
      if (!Number.isFinite(yAmt) || yAmt <= 0) {
        return res.status(400).json({ error: 'Total yield must be greater than 0' });
      }
      if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(price) || price < 0) {
        return res.status(400).json({ error: 'Costs and prices must be non-negative numbers' });
      }
      if (!cropVariety || !String(cropVariety).trim()) {
        return res.status(400).json({ error: 'Crop/Variety is required' });
      }

      const info = await db.run(
        `INSERT INTO harvests (plotId, year, season, cropVariety, paddyCondition, yieldAmount, yieldUnit, inputCost, sellingPrice, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          plot.id,
          parsedYear,
          season,
          String(cropVariety).trim(),
          condition,
          yAmt,
          yieldUnit,
          cost,
          price,
          String(notes || '').trim(),
        ]
      );

      const created = await db.get(
        `SELECT h.*, COALESCE(NULLIF(p.name, ''), NULLIF(p.village, ''), 'Plot #' || p.id) AS plotName,
                p.village AS plotVillage, p.rawArea, p.areaUnit, p.areaInAcres
         FROM harvests h
         JOIN plots p ON p.id = h.plotId
         WHERE h.id = ?`,
        [Number(info.lastInsertRowid)]
      );
      res.status(201).json(created);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return res.status(409).json({ error: 'A harvest entry for this plot, year, season, and crop variety already exists' });
      }
      res.status(400).json({ error: err.message });
    }
  });

  app.put('/api/harvests/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await db.get('SELECT * FROM harvests WHERE id = ?', [id]);
      if (!existing) {
        return res.status(404).json({ error: 'Harvest record not found' });
      }

      const plotId = req.body.plotId !== undefined ? Number(req.body.plotId) : existing.plotId;
      const plot = await db.get('SELECT * FROM plots WHERE id = ?', [plotId]);
      if (!plot) {
        return res.status(400).json({ error: 'Valid plotId is required' });
      }

      const year = req.body.year !== undefined ? Number(req.body.year) : existing.year;
      const season = req.body.season !== undefined ? req.body.season : existing.season;
      const cropVariety = req.body.cropVariety !== undefined ? String(req.body.cropVariety).trim() : existing.cropVariety;
      const isPaddy = /paddy/i.test(String(cropVariety || ''));
      const rawCond = req.body.paddyCondition !== undefined ? String(req.body.paddyCondition) : (existing.paddyCondition ?? (isPaddy ? 'Raw Paddy' : ''));
      const paddyCondition = isPaddy ? rawCond : '';
      const yieldAmount = req.body.yieldAmount !== undefined ? Number(req.body.yieldAmount) : existing.yieldAmount;
      const yieldUnit = req.body.yieldUnit !== undefined ? req.body.yieldUnit : existing.yieldUnit;
      const inputCost = req.body.inputCost !== undefined ? Number(req.body.inputCost) : existing.inputCost;
      const sellingPrice = req.body.sellingPrice !== undefined ? Number(req.body.sellingPrice) : existing.sellingPrice;
      const notes = req.body.notes !== undefined ? String(req.body.notes).trim() : existing.notes;

      if (season !== 'Sarva' && season !== 'Dalva') {
        return res.status(400).json({ error: 'Season must be Sarva or Dalva' });
      }
      if (paddyCondition !== '' && paddyCondition !== 'Raw Paddy' && paddyCondition !== 'Dry Paddy') {
        return res.status(400).json({ error: 'paddyCondition must be Raw Paddy or Dry Paddy' });
      }
      if (yieldUnit !== 'Bags (75kg)' && yieldUnit !== 'Quintals') {
        return res.status(400).json({ error: 'yieldUnit must be Bags (75kg) or Quintals' });
      }
      if (!Number.isFinite(yieldAmount) || yieldAmount <= 0) {
        return res.status(400).json({ error: 'Total yield must be greater than 0' });
      }

      await db.run(
        `UPDATE harvests
         SET plotId = ?, year = ?, season = ?, cropVariety = ?, paddyCondition = ?, yieldAmount = ?, yieldUnit = ?,
             inputCost = ?, sellingPrice = ?, notes = ?, updatedAt = datetime('now')
         WHERE id = ?`,
        [plotId, year, season, cropVariety, paddyCondition, yieldAmount, yieldUnit, inputCost, sellingPrice, notes, id]
      );

      const updated = await db.get(
        `SELECT h.*, COALESCE(NULLIF(p.name, ''), NULLIF(p.village, ''), 'Plot #' || p.id) AS plotName,
                p.village AS plotVillage, p.rawArea, p.areaUnit, p.areaInAcres
         FROM harvests h
         JOIN plots p ON p.id = h.plotId
         WHERE h.id = ?`,
        [id]
      );
      res.json(updated);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return res.status(409).json({ error: 'A harvest entry for this plot, year, season, and crop variety already exists' });
      }
      res.status(400).json({ error: err.message });
    }
  });

  app.delete('/api/harvests/:id', auth.requireDeletePassword, async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const info = await db.run('DELETE FROM harvests WHERE id = ?', [id]);
      if (info.changes === 0) {
        return res.status(404).json({ error: 'Harvest record not found' });
      }
      res.json({ deleted: true, id });
    } catch (err) {
      next(err);
    }
  });

  // Serve built frontend locally in production if dist/ exists (skipped on Vercel static CDN)
  const distDir = path.resolve(__dirname, '../dist');
  if (!process.env.VERCEL && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({ app: 'Harvest Analytics API', ok: true, database: db.isRemote ? 'turso' : 'sqlite', health: '/api/health' });
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: err?.message || 'Internal server error' });
  });

  return { app, db };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const port = Number(process.env.PORT || 5000);
  const { app, db } = createApp();
  app.listen(port, () => {
    console.log(`Harvest Analytics backend listening on http://localhost:${port} (${db.isRemote ? 'Turso' : 'Local SQLite'})`);
  });
}
