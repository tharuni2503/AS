'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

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

async function waitForHealth(base, child, timeoutMs = 15000) {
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

test('HTTP PUT/GET round trip keeps Google review metadata for admin', async (t) => {
  const port = await freePort();
  const base = 'http://127.0.0.1:' + port;
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'as-content-roundtrip-'));
  const env = Object.assign({}, process.env);
  for (const key of ['DATABASE_URL', 'POSTGRES_URL', 'NODE_ENV', 'AS_TRUST_PROXY', 'AS_TRUST_PLATFORM_IP', 'AS_CLIENT_IP_SECRET']) {
    delete env[key];
  }
  env.PORT = String(port);
  env.AS_DATA_DIR = dataDir;
  env.ADMIN_EMAIL = 'local-test@example.test';
  env.ADMIN_PASSWORD = 'LocalRoundTripTest!2026';

  const child = spawn(process.execPath, [
    '-e',
    "process.loadEnvFile = () => {}; require('./server/index.js').boot()"
  ], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });

  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

  t.after(async () => {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await Promise.race([once(child, 'exit'), new Promise((resolve) => setTimeout(resolve, 3000))]);
      if (child.exitCode === null) child.kill('SIGKILL');
    }
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  try {
    await waitForHealth(base, child);

    const loginResponse = await fetch(base + '/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })
    });
    assert.equal(loginResponse.status, 200, stderr);
    const login = await loginResponse.json();
    assert.equal(login.ok, true);
    const cookie = sessionCookie(loginResponse);

    const sample = [{
      id: 'TST-ROUNDTRIP',
      name: 'Round Trip Client',
      quote: 'The full review text stays intact.',
      product: 'Google Review',
      location: 'Google Maps',
      source: 'google_maps',
      googleReviewId: 'google-review-roundtrip',
      rating: 5,
      date: '2026-11-30',
      published: true
    }];

    const putResponse = await fetch(base + '/api/content/testimonials', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-csrf-token': login.csrfToken, cookie },
      body: JSON.stringify(sample)
    });
    assert.equal(putResponse.status, 200, stderr);
    const put = await putResponse.json();
    assert.equal(put.ok, true);

    const getResponse = await fetch(base + '/api/content?scope=admin', { headers: { cookie } });
    assert.equal(getResponse.status, 200, stderr);
    const data = await getResponse.json();
    assert.equal(data.scope, 'admin');
    assert.equal((data.testimonials || []).length, 1);

    const stored = data.testimonials[0];
    assert.equal(stored.id, sample[0].id);
    assert.equal(stored.name, sample[0].name);
    assert.equal(stored.quote, sample[0].quote);
    assert.equal(stored.source, 'google_maps');
    assert.equal(stored.googleReviewId, 'google-review-roundtrip');
    assert.equal(stored.rating, 5);
    assert.equal(stored.date, '2026-11-30');
    assert.equal(stored.published, true);
  } catch (error) {
    throw new Error(String(error && error.message ? error.message : error) + (stderr ? '\n' + stderr : ''));
  }
});
