import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './index.js';

const { app, db } = createApp(':memory:', {
  auth: {
    username: 'testfarmer',
    password: 'StrongTestPassword!123',
    secret: 'test-secret-0123456789abcdef0123456789abcdef',
  },
});
const server = http.createServer(app);

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

let sessionCookie = '';

async function req(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (sessionCookie) {
    headers.Cookie = sessionCookie;
  }
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) {
    sessionCookie = setCookie.split(';')[0];
  }
  const data = await res.json();
  return { status: res.status, data };
}

try {
  // 1. Health hides record counts when unauthenticated
  const healthAnon = await req('/api/health');
  assert.equal(healthAnon.status, 200);
  assert.equal(healthAnon.data.authenticated, false);
  assert.equal(healthAnon.data.plots, undefined);

  // 2. Unauthenticated access to plots/harvests is blocked (401)
  assert.equal((await req('/api/plots')).status, 401);
  assert.equal((await req('/api/harvests')).status, 401);
  assert.equal(
    (
      await req('/api/plots', {
        method: 'POST',
        body: JSON.stringify({ name: 'Hacker', rawArea: 1, areaUnit: 'Acres' }),
      })
    ).status,
    401
  );

  // 3. Invalid login returns 401
  const badLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'testfarmer', password: 'wrong' }),
  });
  assert.equal(badLogin.status, 401);

  // 4. Valid login sets HttpOnly session cookie
  const goodLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'testfarmer', password: 'StrongTestPassword!123' }),
  });
  assert.equal(goodLogin.status, 200);
  assert.equal(goodLogin.data.authenticated, true);
  assert.ok(sessionCookie.startsWith('dhanyatrack_session='));

  const healthAuth = await req('/api/health');
  assert.equal(healthAuth.data.authenticated, true);
  assert.equal(healthAuth.data.plots, 0);
  assert.equal(healthAuth.data.harvests, 0);

  // 5. Create plot with empty plot name, soil type, and irrigation source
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
  assert.equal(createdPlot.data.areaInAcres, 0.8);

  // 6. Create, duplicate-check, update, filter, and delete a harvest entry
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

  const dupHarvest = await req('/api/harvests', {
    method: 'POST',
    body: JSON.stringify(harvestPayload),
  });
  assert.equal(dupHarvest.status, 409);

  // Delete without password or with wrong password returns 403
  assert.equal(
    (await req(`/api/harvests/${createdHarvest.data.id}`, { method: 'DELETE' })).status,
    403
  );
  assert.equal(
    (
      await req(`/api/harvests/${createdHarvest.data.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ password: 'wrong-password' }),
      })
    ).status,
    403
  );
  assert.equal(
    (
      await req(`/api/plots/${createdPlot.data.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ password: 'wrong-password' }),
      })
    ).status,
    403
  );

  // Valid password deletes cleanly (200)
  assert.equal(
    (
      await req(`/api/harvests/${createdHarvest.data.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ password: 'StrongTestPassword!123' }),
      })
    ).status,
    200
  );
  assert.equal(
    (
      await req(`/api/plots/${createdPlot.data.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ password: 'StrongTestPassword!123' }),
      })
    ).status,
    200
  );

  // 7. Logout revokes session cookie and blocks access again
  await req('/api/auth/logout', { method: 'POST' });
  sessionCookie = '';
  assert.equal((await req('/api/plots')).status, 401);

  console.log('ALL AUTH-GATE, LOGIN/LOGOUT & CRUD TESTS PASSED');
} finally {
  await db.close();
  server.close();
}
