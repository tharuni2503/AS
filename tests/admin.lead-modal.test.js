'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const ADMIN_EMAIL = 'lead-modal@test.local';
const ADMIN_PASSWORD = 'TestPass123!';

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

async function waitForHealth(base, child, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error('Test API exited with code ' + child.exitCode);
    try {
      const response = await fetch(base + '/api/health', { signal: AbortSignal.timeout(1000) });
      if (response.ok) return;
    } catch { /* not listening yet */ }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error('Test API did not become healthy within ' + timeoutMs + 'ms');
}

function sessionCookie(response) {
  const values = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : [response.headers.get('set-cookie') || ''];
  const cookie = values.find((value) => /^as_session=/i.test(value));
  assert.ok(cookie, 'login response did not set an as_session cookie');
  return cookie.split(';')[0];
}

async function login(base) {
  const response = await fetch(base + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
  });
  const json = await response.json().catch(() => null);
  assert.equal(response.status, 200, 'admin login should succeed');
  return { cookie: sessionCookie(response), csrf: json && json.csrfToken ? json.csrfToken : '' };
}

async function api(base, pathname, { method = 'GET', body, session } = {}) {
  const headers = {};
  if (session) {
    headers.Cookie = session.cookie;
    headers['X-CSRF-Token'] = session.csrf;
  }
  let payload;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const response = await fetch(base + pathname, { method, headers, body: payload });
  const json = await response.json().catch(() => null);
  return { status: response.status, json };
}

test('admin lead modal saves every edited field without throwing', async (t) => {
  // Guard the exact regression: the patch object referenced undeclared
  // email/city/product variables, so the modal threw before sending a request.
  const adminJs = fs.readFileSync(path.join(ROOT, 'site', 'public', 'assets', 'js', 'admin.js'), 'utf8');
  const patchBlock = adminJs.match(/const patch = \{[\s\S]*?message: payload\.message\s*\};/);
  assert.ok(patchBlock, 'lead modal patch block exists');
  assert.match(patchBlock[0], /email:\s*payload\.email/, 'email comes from the validated payload');
  assert.match(patchBlock[0], /city:\s*payload\.city/, 'city comes from the validated payload');
  assert.match(patchBlock[0], /product:\s*payload\.product/, 'product comes from the validated payload');
  assert.doesNotMatch(patchBlock[0], /\bname, phone, email, city, product\b/, 'no bare undeclared identifiers');
  assert.match(adminJs, /priority: e\.priority \|\| 'Medium'/, 'priority survives a server round-trip');
  assert.match(adminJs, /owner: e\.assignedTo \|\| e\.owner \|\| 'Admin'/, 'owner survives a server round-trip');
  assert.match(adminJs, /modal save failed/, 'unexpected save errors surface to the user');
  assert.match(adminJs, /const toISODate = /, 'date inputs normalise legacy display dates');
  assert.match(adminJs, /followUpDate: toISODate\(e\.followUpDate\)/, 'server follow-up dates reach the date input as ISO');
  assert.match(adminJs, /lead\.followUpDate \? toISODate\(lead\.followUpDate\)/, 'the modal never feeds a display string to a date input');

  const port = await freePort();
  const base = 'http://127.0.0.1:' + port;
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'as-lead-modal-'));
  const env = Object.assign({}, process.env);
  for (const key of ['DATABASE_URL', 'POSTGRES_URL', 'NODE_ENV', 'AS_TRUST_PROXY', 'AS_TRUST_PLATFORM_IP', 'AS_CLIENT_IP_SECRET']) delete env[key];
  env.PORT = String(port);
  env.AS_DATA_DIR = dataDir;
  env.ADMIN_EMAIL = ADMIN_EMAIL;
  env.ADMIN_PASSWORD = ADMIN_PASSWORD;
  env.APP_URL = base;
  env.AS_API_RATE_LIMIT = '500';

  const child = spawn(process.execPath, [
    '-e',
    "process.loadEnvFile = () => {}; require('./server/index.js').boot()"
  ], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });

  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

  t.after(async () => {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await new Promise((resolve) => setTimeout(resolve, 300));
      if (child.exitCode === null) { try { child.kill('SIGKILL'); } catch { /* already gone */ } }
    }
    try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* best effort */ }
  });

  await waitForHealth(base, child);
  const session = await login(base);

  const created = await api(base, '/api/enquiries', {
    method: 'POST',
    body: {
      name: 'Original Lead', phone: '9876543210', email: 'original@example.com',
      product: 'Home Loan', amount: '500000', city: 'Hyderabad', message: 'original',
      source: 'Website form', consent: true, submissionId: 'SUB-LEAD-MODAL-1'
    }
  });
  assert.equal(created.status, 201, 'test enquiry should be created: ' + (stderr || ''));
  const id = created.json && created.json.id;
  assert.ok(id, 'created enquiry has an id');

  const edit = {
    name: 'Edited Lead', phone: '9876501234', email: 'edited@example.com',
    city: 'Secunderabad', product: 'Personal Loan', amount: '12,50,000',
    income: '90000', employment: 'Salaried', source: 'Phone call',
    submissionId: 'SUB-LEAD-MODAL-2', consent: true, status: 'Contacted',
    priority: 'High', owner: 'Advisor A', followUpDate: '2026-12-20',
    lastContactedAt: '2026-12-02', message: 'Updated note'
  };

  const patched = await api(base, '/api/enquiries/' + encodeURIComponent(id), {
    method: 'PATCH',
    session,
    body: edit
  });
  assert.equal(patched.status, 200, 'PATCH should succeed: ' + JSON.stringify(patched.json));
  assert.equal(patched.json.ok, true);
  for (const [key, value] of Object.entries(edit)) {
    assert.deepEqual(patched.json.enquiry[key], value, 'PATCH response keeps ' + key);
  }

  const listed = await api(base, '/api/enquiries', { session });
  assert.equal(listed.status, 200);
  const saved = (listed.json.enquiries || []).find((item) => item.id === id);
  assert.ok(saved, 'saved enquiry is returned by the list endpoint');
  for (const [key, value] of Object.entries(edit)) {
    assert.deepEqual(saved[key], value, 'reloaded enquiry keeps ' + key);
  }
});
