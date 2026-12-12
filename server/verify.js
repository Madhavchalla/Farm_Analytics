import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './index.js';

const { app, db } = createApp(':memory:');
const server = http.createServer(app);

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

async function req(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json();
  return { status: res.status, data };
}

try {
  // 1. Clean startup verification (no dummy data)
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.plots, 0);
  assert.equal(health.data.harvests, 0);

  // 2. Create plot in Cents (80 Cents -> 0.80 Acres)
  const createdPlot = await req('/api/plots', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Edulamaddali',
      village: 'Edulamaddali',
      rawArea: 80,
      areaUnit: 'Cents',
      soilType: 'Delta Alluvial Clay Loam',
      irrigationSource: 'Canal',
    }),
  });
  assert.equal(createdPlot.status, 201);
  assert.equal(createdPlot.data.areaInAcres, 0.8);

  // 3. Duplicate plot name prevention (case-insensitive)
  const dupPlot = await req('/api/plots', {
    method: 'POST',
    body: JSON.stringify({
      name: 'edulamaddali',
      village: 'Edulamaddali',
      rawArea: 80,
      areaUnit: 'Cents',
    }),
  });
  assert.equal(dupPlot.status, 409);

  // 4. Create, duplicate-check, update, filter, and delete a harvest entry
  const harvestPayload = {
    plotId: createdPlot.data.id,
    year: 2026,
    season: 'Sarva',
    cropVariety: 'Paddy - BPT 5204',
    yieldAmount: 27.6,
    yieldUnit: 'Bags (75kg)',
    inputCost: 23200,
    sellingPrice: 1920,
    notes: 'Original entry',
  };

  const createdHarvest = await req('/api/harvests', {
    method: 'POST',
    body: JSON.stringify(harvestPayload),
  });
  assert.equal(createdHarvest.status, 201);
  assert.equal(createdHarvest.data.plotName, 'Edulamaddali');

  const dupHarvest = await req('/api/harvests', {
    method: 'POST',
    body: JSON.stringify(harvestPayload),
  });
  assert.equal(dupHarvest.status, 409);

  const filtered = await req('/api/harvests?year=2026&season=Sarva');
  assert.equal(filtered.status, 200);
  assert.equal(filtered.data.length, 1);

  const updatedHarvest = await req(`/api/harvests/${createdHarvest.data.id}`, {
    method: 'PUT',
    body: JSON.stringify({ yieldAmount: 28.0 }),
  });
  assert.equal(updatedHarvest.status, 200);
  assert.equal(updatedHarvest.data.yieldAmount, 28.0);

  const delHarvest = await req(`/api/harvests/${createdHarvest.data.id}`, { method: 'DELETE' });
  assert.equal(delHarvest.status, 200);

  const delPlot = await req(`/api/plots/${createdPlot.data.id}`, { method: 'DELETE' });
  assert.equal(delPlot.status, 200);

  console.log('ALL CLEAN-START, DUPLICATE-PREVENTION & CRUD TESTS PASSED');
} finally {
  db.close();
  server.close();
}
