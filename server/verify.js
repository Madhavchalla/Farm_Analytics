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

  // 2. Create plot with empty plot name, soil type, and irrigation source
  const createdPlot = await req('/api/plots', {
    method: 'POST',
    body: JSON.stringify({
      name: '',
      village: 'Edulamaddali',
      rawArea: 80,
      areaUnit: 'Cents',
      soilType: '',
      irrigationSource: '',
    }),
  });
  assert.equal(createdPlot.status, 201);
  assert.equal(createdPlot.data.name, '');
  assert.equal(createdPlot.data.village, 'Edulamaddali');
  assert.equal(createdPlot.data.areaInAcres, 0.8);

  // 3. Allow another plot with empty name too
  const secondEmptyNamePlot = await req('/api/plots', {
    method: 'POST',
    body: JSON.stringify({
      name: '',
      village: '',
      rawArea: 1,
      areaUnit: 'Acres',
    }),
  });
  assert.equal(secondEmptyNamePlot.status, 201);

  // 4. Create, duplicate-check, update, filter, and delete a harvest entry
  const harvestPayload = {
    plotId: createdPlot.data.id,
    year: 2026,
    season: 'Sarva',
    cropVariety: 'Paddy - BPT 5204',
    paddyCondition: 'Dry Paddy',
    yieldAmount: 27.6,
    yieldUnit: 'Bags (75kg)',
    inputCost: 0,
    sellingPrice: 0,
    notes: '',
  };

  const createdHarvest = await req('/api/harvests', {
    method: 'POST',
    body: JSON.stringify(harvestPayload),
  });
  assert.equal(createdHarvest.status, 201);
  assert.equal(createdHarvest.data.plotName, 'Edulamaddali');
  assert.equal(createdHarvest.data.paddyCondition, 'Dry Paddy');

  // Non-paddy crop (Black Gram / Red Gram) automatically clears paddyCondition
  const pulseHarvest = await req('/api/harvests', {
    method: 'POST',
    body: JSON.stringify({
      plotId: createdPlot.data.id,
      year: 2026,
      season: 'Dalva',
      cropVariety: 'Red Gram',
      paddyCondition: 'Raw Paddy',
      yieldAmount: 7.5,
      yieldUnit: 'Quintals',
      inputCost: 9000,
      sellingPrice: 6800,
    }),
  });
  assert.equal(pulseHarvest.status, 201);
  assert.equal(pulseHarvest.data.paddyCondition, '');
  await req(`/api/harvests/${pulseHarvest.data.id}`, { method: 'DELETE' });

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

  await req(`/api/plots/${createdPlot.data.id}`, { method: 'DELETE' });
  await req(`/api/plots/${secondEmptyNamePlot.data.id}`, { method: 'DELETE' });

  console.log('ALL OPTIONAL-FIELD, EMPTY-NAME & CRUD TESTS PASSED');
} finally {
  db.close();
  server.close();
}
