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
  // 1. Health & seed verification
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.plots, 2);
  assert.equal(health.data.harvests, 20);

  // 2. Verify pre-loaded plots (80 Cents = 0.80 Acres, 1 Acre = 1.00 Acre)
  const plotsRes = await req('/api/plots');
  assert.equal(plotsRes.status, 200);
  const edula = plotsRes.data.find((p) => p.name === 'Edulamaddali');
  const busha = plotsRes.data.find((p) => p.name === 'Bushanagulla');
  assert.ok(edula && busha, 'Both default plots should exist');
  assert.equal(edula.rawArea, 80);
  assert.equal(edula.areaUnit, 'Cents');
  assert.equal(edula.areaInAcres, 0.8);
  assert.equal(busha.areaInAcres, 1.0);

  // 3. Create new plot in Cents (125 Cents -> 1.25 Acres)
  const createdPlot = await req('/api/plots', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Gudivada West',
      village: 'Gudivada',
      rawArea: 125,
      areaUnit: 'Cents',
      soilType: 'Clay Loam',
      irrigationSource: 'Canal',
    }),
  });
  assert.equal(createdPlot.status, 201);
  assert.equal(createdPlot.data.areaInAcres, 1.25);

  // 4. Create, update, filter, and delete a harvest entry
  const createdHarvest = await req('/api/harvests', {
    method: 'POST',
    body: JSON.stringify({
      plotId: createdPlot.data.id,
      year: 2026,
      season: 'Sarva',
      cropVariety: 'Paddy - BPT 5204',
      yieldAmount: 42.5,
      yieldUnit: 'Bags (75kg)',
      inputCost: 29000,
      sellingPrice: 1950,
      notes: 'Test entry',
    }),
  });
  assert.equal(createdHarvest.status, 201);
  assert.equal(createdHarvest.data.plotName, 'Gudivada West');

  const filtered = await req('/api/harvests?year=2026&season=Sarva');
  assert.equal(filtered.status, 200);
  assert.equal(filtered.data.length, 3);

  const updatedHarvest = await req(`/api/harvests/${createdHarvest.data.id}`, {
    method: 'PUT',
    body: JSON.stringify({ yieldAmount: 44.0 }),
  });
  assert.equal(updatedHarvest.status, 200);
  assert.equal(updatedHarvest.data.yieldAmount, 44.0);

  const delHarvest = await req(`/api/harvests/${createdHarvest.data.id}`, { method: 'DELETE' });
  assert.equal(delHarvest.status, 200);

  const delPlot = await req(`/api/plots/${createdPlot.data.id}`, { method: 'DELETE' });
  assert.equal(delPlot.status, 200);

  console.log('ALL API & SQLITE TESTS PASSED');
} finally {
  db.close();
  server.close();
}
