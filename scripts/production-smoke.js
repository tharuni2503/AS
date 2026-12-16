'use strict';
/*
 * Read-only production smoke test for https://as-1ysm.onrender.com
 * Never writes data, never submits enquiries.
 *
 * Usage: node scripts/production-smoke.js [baseUrl]
 * Exit code 0 = all checks passed, 1 = at least one failed.
 */

const BASE = (process.argv[2] || 'https://as-1ysm.onrender.com').replace(/\/$/, '');
const ATTEMPTS = 3;
const TIMEOUT_MS = 30000;

const checks = [
  {
    name: 'API health',
    path: '/api/health',
    expect: 200,
    verify: (body) => {
      const data = JSON.parse(body);
      if (data.ok !== true) throw new Error('health payload missing ok:true');
      return 'backend=' + (data.backend || '?');
    }
  },
  {
    name: 'Homepage',
    path: '/',
    expect: 200,
    verify: (body) => {
      if (!/<title>[^<]*AS Financial/i.test(body)) throw new Error('homepage title missing');
      return 'title present';
    }
  },
  { name: 'Loans page', path: '/loans.html', expect: 200 },
  { name: 'Lenders page', path: '/lenders.html', expect: 200 },
  { name: 'Calculators page', path: '/calculators.html', expect: 200 },
  { name: 'Contact page', path: '/contact.html', expect: 200 },
  {
    name: 'Admin page (noindex)',
    path: '/admin.html',
    expect: 200,
    verify: (_body, res) => {
      const tag = res.headers.get('x-robots-tag') || '';
      if (!/noindex/i.test(tag)) throw new Error('admin page is missing the noindex header');
      return 'X-Robots-Tag: ' + tag;
    }
  },
  { name: 'robots.txt', path: '/robots.txt', expect: 200 },
  { name: 'sitemap.xml', path: '/sitemap.xml', expect: 200 },
  {
    name: 'Protected API rejects anonymous access',
    path: '/api/enquiries',
    expect: 401
  },
  {
    name: 'Unknown route returns 404',
    path: '/__smoke_unknown_page__',
    expect: 404
  },
  {
    name: 'Sensitive file is not exposed',
    path: '/.env',
    expect: 404
  }
];

async function request(pathname) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(BASE + pathname, {
      redirect: 'manual',
      headers: { 'user-agent': 'as-production-smoke/1.0' },
      signal: controller.signal
    });
    const body = await res.text();
    return { status: res.status, headers: res.headers, body };
  } finally {
    clearTimeout(timer);
  }
}

async function runCheck(check) {
  let lastError = null;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const res = await request(check.path);
      // Render free instances can answer 502/503 while waking up - retry those.
      if ([502, 503, 504].includes(res.status) && attempt < ATTEMPTS) {
        lastError = new Error('HTTP ' + res.status + ' (waking up?)');
        await new Promise((resolve) => setTimeout(resolve, 5000 * attempt));
        continue;
      }
      if (res.status !== check.expect) throw new Error('expected HTTP ' + check.expect + ', got ' + res.status);
      const detail = check.verify ? check.verify(res.body, res) : '';
      return { ok: true, detail };
    } catch (error) {
      lastError = error;
      if (attempt < ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, 3000 * attempt));
    }
  }
  return { ok: false, detail: lastError && lastError.message ? lastError.message : String(lastError) };
}

(async () => {
  console.log('Production smoke test against ' + BASE + '\n');
  let failed = 0;
  for (const check of checks) {
    const result = await runCheck(check);
    if (!result.ok) failed++;
    const line = (result.ok ? 'PASS' : 'FAIL') + '  ' + check.name.padEnd(38) + ' ' + check.path;
    console.log(line + (result.detail ? '  (' + result.detail + ')' : ''));
  }
  console.log('\n' + (checks.length - failed) + '/' + checks.length + ' checks passed');
  process.exit(failed === 0 ? 0 : 1);
})();
