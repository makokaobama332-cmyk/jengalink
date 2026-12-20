'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID, scryptSync } = require('node:crypto');
const { once } = require('node:events');
const { mkdtemp, rm, writeFile } = require('node:fs/promises');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');

const backendDir = path.resolve(__dirname, '..');
const adminEmail = 'buildlink-test-admin@example.com';
const adminPassword = 'JengaLink-Test-Admin-9!';
const providerPassword = 'JengaLink-Test-Provider-9!';
const professionalIds = [randomUUID(), randomUUID()];
const supplierIds = [randomUUID(), randomUUID()];
let dataDir;
let serverProcess;
let baseUrl;
let projectRequest;

async function availablePort() {
  const listener = net.createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function readResponse(response) {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function startTestServer() {
  dataDir = await mkdtemp(path.join(os.tmpdir(), 'buildlink-backend-test-'));
  const locationData = require(path.join(backendDir, 'data', 'kenya-locations.json'));
  const region = 'Nairobi';
  const district = Object.keys(locationData[region].districts)[0];
  const ward = locationData[region].districts[district].wards[0];
  const salt = '0123456789abcdef0123456789abcdef';
  const passwordHash = scryptSync(providerPassword, salt, 64).toString('hex');
  const providers = [
    ...professionalIds.map((id, index) => ({
      id,
      role: 'professional',
      name: `Test Architect ${index + 1}`,
      email: `test-architect-${index + 1}@example.com`,
      phone: '+255700000001',
      profession: 'architect',
      yearsExperience: 5 + index,
      profile: 'Integration test professional.',
      region,
      district,
      ward,
      active: true,
      verified: true,
      salt,
      passwordHash,
    })),
    ...supplierIds.map((id, index) => ({
      id,
      role: 'supplier',
      name: `Test Supplier ${index + 1}`,
      contactName: `Test Supplier Contact ${index + 1}`,
      businessName: `Test Cement Supplier ${index + 1}`,
      email: `test-supplier-${index + 1}@example.com`,
      phone: '+255700000002',
      businessType: 'cement',
      description: 'Integration test supplier.',
      region,
      district,
      ward,
      active: true,
      verified: true,
      salt,
      passwordHash,
    })),
  ];
  await writeFile(path.join(dataDir, 'users.json'), `${JSON.stringify(providers)}\n`);
  const port = await availablePort();
  baseUrl = `http://127.0.0.1:${port}`;
  let output = '';
  serverProcess = spawn(process.execPath, [path.join(backendDir, 'server.js')], {
    cwd: backendDir,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(port),
      DATA_DIR: dataDir,
      NODE_ENV: 'test',
      ADMIN_EMAIL: adminEmail,
      ADMIN_PASSWORD: adminPassword,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  serverProcess.stdout.setEncoding('utf8').on('data', (chunk) => { output += chunk; });
  serverProcess.stderr.setEncoding('utf8').on('data', (chunk) => { output += chunk; });

  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (serverProcess.exitCode !== null) {
      throw new Error(`Test server exited before becoming healthy.\n${output}`);
    }
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch {
      // The listener is not ready yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Test server did not become healthy in time.\n${output}`);
}

async function stopTestServer() {
  if (serverProcess && serverProcess.exitCode === null && serverProcess.signalCode === null) {
    const exited = once(serverProcess, 'exit');
    serverProcess.kill();
    await exited;
  }
  if (dataDir) await rm(dataDir, { recursive: true, force: true });
}

before(startTestServer);
after(stopTestServer);

test('serves health and the complete project catalog', async () => {
  const healthResponse = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthResponse.status, 200);
  assert.match(healthResponse.headers.get('content-security-policy') || '', /default-src 'self'/);
  assert.deepEqual(await readResponse(healthResponse), { status: 'ok' });

  const catalogResponse = await fetch(`${baseUrl}/api/catalog`);
  const catalog = await readResponse(catalogResponse);
  assert.equal(catalogResponse.status, 200);
  assert.equal(catalog.trades.length, 12);
  assert.equal(catalog.supplierCategories.length, 11);
  assert.equal(catalog.regions.length, 47);
});

test('rejects invalid project requests with field errors', async () => {
  const response = await fetch(`${baseUrl}/api/requests`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  const result = await readResponse(response);
  assert.equal(response.status, 422);
  assert.equal(result.error, 'Please correct the highlighted project details.');
  assert.ok(result.fields.name);
  assert.ok(result.fields.trades);
});

test('saves a guest project request and protects its review link', async () => {
  const catalogResponse = await fetch(`${baseUrl}/api/catalog`);
  const catalog = await readResponse(catalogResponse);
  const region = catalog.regions[0];
  const district = Object.keys(catalog.locations[region].districts)[0];
  const ward = catalog.locations[region].districts[district].wards[0];
  const response = await fetch(`${baseUrl}/api/requests`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Client',
      email: 'test-client@example.com',
      phone: '+255700000000',
      region,
      district,
      ward,
      projectType: 'residential',
      budgetKsh: 1500000,
      trades: ['architect'],
      supplierCategories: [],
      supplierIds: [],
      details: 'Automated test project request.',
    }),
  });
  const result = await readResponse(response);
  assert.equal(response.status, 201);
  assert.ok(result.request.id);
  assert.ok(result.reviewToken);
  projectRequest = { id: result.request.id, token: result.reviewToken };

  const reviewResponse = await fetch(`${baseUrl}/api/client/requests/${projectRequest.id}`, {
    headers: { 'x-client-token': projectRequest.token },
  });
  const review = await readResponse(reviewResponse);
  assert.equal(reviewResponse.status, 200);
  assert.equal(review.status, 'received');
  assert.deepEqual(review.supplierCategories, []);
  assert.equal(review.supplierSelectionComplete, false);
  assert.equal(review.availableProfessionals[0].professionals.length, 2);
  assert.equal(review.supplierRecommendations[0].suppliers.length, 2);
  assert.equal(Object.hasOwn(review, 'clientTokenHash'), false);

  const privateResponse = await fetch(`${baseUrl}/api/client/requests/${projectRequest.id}`);
  assert.equal(privateResponse.status, 404);
});

test('lets clients replace professionals and suppliers, including an accepted professional', async () => {
  assert.ok(projectRequest, 'project request test must run first');
  const accountResponse = await fetch(`${baseUrl}/api/clients`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Client',
      email: 'test-client@example.com',
      password: 'JengaLink-Test-Client-9!',
    }),
  });
  const account = await readResponse(accountResponse);
  assert.equal(accountResponse.status, 201);
  const clientCookie = accountResponse.headers.get('set-cookie').split(';', 1)[0];
  const claimResponse = await fetch(`${baseUrl}/api/client/requests/${projectRequest.id}/claim`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: clientCookie },
    body: JSON.stringify({ reviewToken: projectRequest.token }),
  });
  assert.equal(claimResponse.status, 200);
  assert.equal((await readResponse(claimResponse)).request.id, projectRequest.id);

  const consumedLinkResponse = await fetch(`${baseUrl}/api/client/requests/${projectRequest.id}`, {
    headers: { 'x-client-token': projectRequest.token },
  });
  assert.equal(consumedLinkResponse.status, 404);

  async function clientRequest(path, body) {
    return fetch(`${baseUrl}/api/client/requests/${projectRequest.id}${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: clientCookie,
      },
      body: JSON.stringify(body),
    });
  }

  const earlySupplierResponse = await clientRequest('/suppliers/confirm', { selections: [] });
  assert.equal(earlySupplierResponse.status, 409);
  assert.match((await readResponse(earlySupplierResponse)).error, /Confirm your professional team/);

  const confirmedProfessionals = await clientRequest('/confirm', {
    selections: [{ profession: 'architect', professionalId: professionalIds[0] }],
  });
  assert.equal(confirmedProfessionals.status, 200);
  const changedProfessionals = await clientRequest('/confirm', {
    selections: [
      { profession: 'architect', professionalId: professionalIds[0] },
      { profession: 'architect', professionalId: professionalIds[1] },
    ],
  });
  assert.equal(changedProfessionals.status, 200);
  assert.equal((await readResponse(changedProfessionals)).updated, true);
  const multiProfessionalReviewResponse = await fetch(`${baseUrl}/api/client/requests/${projectRequest.id}`, {
    headers: { cookie: clientCookie },
  });
  assert.deepEqual((await readResponse(multiProfessionalReviewResponse)).selectedProfessionalIds, professionalIds);

  const professionalLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'test-architect-2@example.com', password: providerPassword }),
  });
  assert.equal(professionalLogin.status, 200);
  const professionalCookie = professionalLogin.headers.get('set-cookie').split(';', 1)[0];
  const professionalRequestsResponse = await fetch(`${baseUrl}/api/professional/requests`, {
    headers: { cookie: professionalCookie },
  });
  const professionalRequests = await readResponse(professionalRequestsResponse);
  assert.equal(professionalRequestsResponse.status, 200);
  assert.equal(professionalRequests.requests[0].assignedProfession, 'architect');
  const professionalAccept = await fetch(`${baseUrl}/api/professional/requests/${projectRequest.id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', cookie: professionalCookie },
    body: JSON.stringify({ response: 'accepted' }),
  });
  assert.equal(professionalAccept.status, 200);
  const replacementAfterAcceptance = await clientRequest('/confirm', {
    selections: [{ profession: 'architect', professionalId: professionalIds[0] }],
  });
  assert.equal(replacementAfterAcceptance.status, 200);
  assert.equal((await readResponse(replacementAfterAcceptance)).updated, true);
  const formerProfessionalRequestsResponse = await fetch(`${baseUrl}/api/professional/requests`, {
    headers: { cookie: professionalCookie },
  });
  assert.equal(formerProfessionalRequestsResponse.status, 200);
  assert.equal((await readResponse(formerProfessionalRequestsResponse)).requests.length, 0);

  const firstSupplier = await clientRequest('/suppliers/confirm', {
    selections: [{ category: 'cement', supplierId: supplierIds[0] }],
  });
  assert.equal(firstSupplier.status, 200);
  const changedSupplier = await clientRequest('/suppliers/confirm', {
    selections: [{ category: 'cement', supplierId: supplierIds[1] }],
  });
  assert.equal(changedSupplier.status, 200);
  assert.equal((await readResponse(changedSupplier)).updated, true);

  const supplierLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'test-supplier-2@example.com', password: providerPassword }),
  });
  assert.equal(supplierLogin.status, 200);
  const supplierCookie = supplierLogin.headers.get('set-cookie').split(';', 1)[0];
  const supplierRequestsResponse = await fetch(`${baseUrl}/api/supplier/requests`, {
    headers: { cookie: supplierCookie },
  });
  const supplierRequests = await readResponse(supplierRequestsResponse);
  assert.equal(supplierRequestsResponse.status, 200);
  assert.equal(supplierRequests.requests.length, 1);
  assert.equal(supplierRequests.requests[0].response, 'pending');
  assert.equal(supplierRequests.requests[0].assignedCategory, 'cement');

  const supplierAccept = await fetch(`${baseUrl}/api/supplier/requests/${projectRequest.id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', cookie: supplierCookie },
    body: JSON.stringify({ response: 'accepted' }),
  });
  assert.equal(supplierAccept.status, 200);
  assert.equal((await readResponse(supplierAccept)).response, 'accepted');
  const lockedSupplierChoice = await clientRequest('/suppliers/confirm', {
    selections: [{ category: 'cement', supplierId: supplierIds[0] }],
  });
  assert.equal(lockedSupplierChoice.status, 200);

  const ownerReviewResponse = await fetch(`${baseUrl}/api/client/requests/${projectRequest.id}`, {
    headers: { cookie: clientCookie },
  });
  assert.equal(ownerReviewResponse.status, 200);

  const reviewResponse = await fetch(`${baseUrl}/api/client/requests/${projectRequest.id}`, {
    headers: { cookie: clientCookie },
  });
  const review = await readResponse(reviewResponse);
  assert.equal(review.professionalSelectionLocked, false);
  assert.deepEqual(review.selectedProfessionalIds, [professionalIds[0]]);
  assert.equal(review.supplierSelectionLocked, false);
  assert.deepEqual(review.selectedSupplierIds, [supplierIds[0]]);
});

test('tells open pages when saved data changes', async () => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const response = await fetch(`${baseUrl}/api/updates`, { signal: controller.signal });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/event-stream/);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const revisions = [];
  try {
    while (revisions.length < 2) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop();
      for (const part of parts) {
        const dataLine = part.split('\n').find((line) => line.startsWith('data: '));
        if (!dataLine) continue;
        revisions.push(JSON.parse(dataLine.slice('data: '.length)).revision);
        if (revisions.length === 1) {
          const created = await fetch(`${baseUrl}/api/clients`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              name: 'Live Update Client',
              email: `live-${randomUUID()}@example.com`,
              password: 'JengaLink-Live-Update-9!',
            }),
          });
          assert.equal(created.status, 201);
        }
      }
    }
  } finally {
    clearTimeout(timeout);
    controller.abort();
    await reader.cancel().catch(() => {});
  }
  assert.equal(revisions.length, 2);
  assert.equal(revisions[1], revisions[0] + 1);
});

test('allows signing in again and only accepts the newest session', async () => {
  async function signIn() {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    });
    const result = await readResponse(response);
    assert.equal(response.status, 200);
    assert.equal(result.user.role, 'admin');
    return response.headers.get('set-cookie').split(';', 1)[0];
  }

  const firstCookie = await signIn();
  const secondCookie = await signIn();
  assert.notEqual(firstCookie, secondCookie);

  const oldSession = await fetch(`${baseUrl}/api/auth/me`, { headers: { cookie: firstCookie } });
  const currentSession = await fetch(`${baseUrl}/api/auth/me`, { headers: { cookie: secondCookie } });
  assert.equal((await readResponse(oldSession)).user, null);
  assert.equal((await readResponse(currentSession)).user.role, 'admin');
});

test('counts each person once when they open the site today', async () => {
  const browser = {
    'user-agent': 'Mozilla/5.0 (JengaLink test browser)',
    'sec-fetch-dest': 'document',
  };
  const first = await fetch(`${baseUrl}/`, { headers: browser });
  assert.equal(first.status, 200);
  const visitorCookie = first.headers.getSetCookie().find((cookie) => cookie.startsWith('jl_visitor='));
  assert.ok(visitorCookie);
  const visitorHeader = visitorCookie.split(';', 1)[0];

  const second = await fetch(`${baseUrl}/`, { headers: { ...browser, cookie: visitorHeader } });
  assert.equal(second.status, 200);

  const bot = await fetch(`${baseUrl}/`, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'sec-fetch-dest': 'document' },
  });
  assert.equal(bot.status, 200);
  assert.equal(bot.headers.getSetCookie().some((cookie) => cookie.startsWith('jl_visitor=')), false);

  const signIn = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
  });
  const session = signIn.headers.get('set-cookie').split(';', 1)[0];
  const visits = await fetch(`${baseUrl}/api/admin/visits`, { headers: { cookie: session } });
  assert.equal(visits.status, 200);
  const body = await readResponse(visits);
  assert.equal(body.people, 1);
  assert.match(body.day, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Array.isArray(body.signIns));
  const adminSignIn = body.signIns.find((entry) => entry.name === 'JengaLink Admin');
  assert.ok(adminSignIn);
  assert.equal(adminSignIn.role, 'admin');
  assert.match(adminSignIn.time, /^\d{2}:\d{2}$/);
  assert.equal(Object.hasOwn(adminSignIn, 'email'), false);
  assert.equal(Object.hasOwn(adminSignIn, 'userId'), false);

  const guest = await fetch(`${baseUrl}/api/admin/visits`);
  assert.equal(guest.status, 401);
});
