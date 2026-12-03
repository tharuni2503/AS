'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let BASE = process.env.AUDIT_BASE_URL || '';
let server = null;
let tempDataDir = null;

async function fetchSafe(targetPath, opts = {}) {
  const res = await fetch(BASE + targetPath, { redirect: 'manual', ...opts });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { res, text, json };
}

test.before(async () => {
  if (BASE) return;
  tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asf-security-'));
  process.env.NODE_ENV = 'test';
  process.env.AS_DATA_DIR = tempDataDir;
  process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'TestPass123!';
  process.env.AS_TRUST_PROXY = '0';
  process.env.DATABASE_URL = '';
  process.env.POSTGRES_URL = '';
  const origLoadEnvFile = process.loadEnvFile;
  process.loadEnvFile = () => {};
  let app;
  try {
    app = require('../server/index.js');
  } finally {
    process.loadEnvFile = origLoadEnvFile;
  }
  if (typeof app.ready === 'function') await app.ready();
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
    server.on('error', reject);
  });
  const addr = server.address();
  BASE = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (tempDataDir) fs.rmSync(tempDataDir, { recursive: true, force: true });
});

test('protected endpoints reject unauthenticated requests', async () => {
  const checks = [
    ['GET', '/api/admin/store'],
    ['GET', '/api/enquiries'],
    ['GET', '/api/users'],
    ['GET', '/api/audit'],
    ['GET', '/api/sessions'],
    ['GET', '/api/admin/export'],
    ['GET', '/api/admin/uploads/test.txt'],
    ['POST', '/api/admin/leads'],
    ['PATCH', '/api/admin/leads/1'],
    ['DELETE', '/api/admin/leads/1'],
    ['PUT', '/api/content/posts'],
    ['POST', '/api/change-password'],
    ['POST', '/api/users'],
    ['POST', '/api/sessions/revoke-others'],
    ['DELETE', '/api/sessions/abc'],
  ];
  for (const [method, p] of checks) {
    const opts = { method };
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      opts.headers = { 'Content-Type': 'application/json' };
      opts.body = '{}';
    }
    const { res } = await fetchSafe(p, opts);
    assert.equal(res.status, 401, `${method} ${p} expected 401, got ${res.status}`);
  }
});

test('sensitive static paths are blocked', async () => {
  const paths = ['/IMPLEMENTATION_PLAN.md', '/README.md', '/package.json', '/.env', '/server/index.js', '/data/db.json'];
  for (const p of paths) {
    const { res } = await fetchSafe(p);
    assert.equal(res.status, 404, `${p} expected 404, got ${res.status}`);
  }
});

test('security headers are present on HTML and API responses', async () => {
  const { res: html } = await fetchSafe('/');
  assert.equal(html.status, 200);
  assert.ok(html.headers.get('content-security-policy'));
  assert.equal(html.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(html.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(html.headers.get('x-frame-options'), 'SAMEORIGIN');

  const { res: admin } = await fetchSafe('/admin.html');
  assert.equal(admin.headers.get('x-robots-tag'), 'noindex, nofollow');

  const { res: api } = await fetchSafe('/api/health');
  assert.equal(api.headers.get('cache-control'), 'no-store');
});

test('unknown API route returns 404 JSON error', async () => {
  const { res, json, text } = await fetchSafe('/api/unknown-route');
  assert.equal(res.status, 404);
  assert.ok(json && typeof json.error === 'string', `expected JSON error, got: ${text}`);
});

test('malformed JSON does not leak stack trace', async () => {
  const { res, text } = await fetchSafe('/api/enquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json'
  });
  assert.equal(res.status, 400);
  assert.ok(!/stack|at\s+\w+\s+\(/i.test(text), 'response should not contain stack trace');
});
