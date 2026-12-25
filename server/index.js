'use strict';

/*
 * AS Financial Services and Solutions - site + content API.
 *
 * Serves the static site from the project root and exposes a small JSON API:
 *   GET    /api/health                 liveness probe
 *   POST   /api/login                  { email, password } -> session cookie + csrf
 *   POST   /api/logout                 revoke session (auth + csrf)
 *   GET    /api/session                who is signed in
 *   GET    /api/content[?scope=admin]  published content (admin scope needs auth)
 *   PUT    /api/content/:section       replace testimonials | gallery | posts | images (auth + csrf)
 *   GET    /api/admin/store            all admin collections (auth)
 *   PUT    /api/admin/store/:name      replace leads|applications|products|partners|tasks|settings (auth + csrf)
 *   GET    /api/admin/:collection      list/search collection items (auth)
 *   POST   /api/admin/:collection      create collection item (auth + csrf)
 *   GET    /api/admin/:collection/:id  get collection item (auth)
 *   PATCH  /api/admin/:collection/:id  update collection item (auth + csrf)
 *   DELETE /api/admin/:collection/:id  delete collection item (auth + csrf)
 *   POST   /api/admin/uploads          upload document file (base64 JSON, auth + csrf)
 *   GET    /api/admin/uploads/:file    download uploaded file (auth)
 *   POST   /api/enquiries              website enquiry (public, rate limited)
 *   GET    /api/enquiries              list enquiries (auth)
 *   PATCH  /api/enquiries/:id          mark handled / add a note (auth + csrf)
 *   DELETE /api/enquiries/:id          remove an enquiry (auth + csrf)
 *
 * Storage: PostgreSQL when DATABASE_URL/POSTGRES_URL is set, otherwise JSON file (data/db.json).
 */

const path = require('node:path');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const crypto = require('node:crypto');
const express = require('express');

// Load environment variables from project root .env
try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const store = require('./store');
const auth = require('./auth');
const validate = require('./validate');
const mailer = require('./mailer');
const whatsapp = require('./whatsapp');
const notifyEmail = require('./notify-email');
const ambakRates = require('./ambak-rates');
const { trimNotificationHistory } = require('./notification-history');
const { safeFetchText, assertSafeUrl } = require('./url-safety');

const ROOT = path.join(__dirname, '..');
const SEO_ORIGIN = new URL(process.env.PUBLIC_SITE_URL || 'https://as-1ysm.onrender.com').origin;
const PUBLIC_DIR = fsSync.existsSync(path.join(ROOT, 'site', 'public')) ? path.join(ROOT, 'site', 'public') : ROOT;
const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'asfinancialservicesandsolution@gmail.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AS@2026';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
// Proxy trust is explicit. Deployments behind a known platform proxy set
// AS_TRUST_PROXY=1; anything else keeps Express on the direct socket address.
const TRUST_PROXY = process.env.AS_TRUST_PROXY === '1';
// Shared secret with the site proxy. When set, only a signed client-IP header
// is accepted for rate limiting; ordinary X-Forwarded-For is never trusted.
const CLIENT_IP_SECRET = process.env.AS_CLIENT_IP_SECRET || '';
let BOOT_FATAL = null;

if (!process.env.ADMIN_PASSWORD) {
  if (IS_PRODUCTION) {
    BOOT_FATAL = '[auth] ADMIN_PASSWORD must be set when NODE_ENV=production. Refusing to start with the default demo password.';
    console.error(BOOT_FATAL);
  } else {
    console.warn('[auth] Using the default demo admin password. Set ADMIN_PASSWORD before going live.');
  }
}

async function ensureBootstrapUser() {
  if (typeof store.listUsers !== 'function') return;
  const users = await store.listUsers();
  const byEmail = (email) => users.find(u => u && String(u.email || '').toLowerCase() === String(email || '').toLowerCase());

  // Configured admin already exists.
  const existing = byEmail(ADMIN_EMAIL);
  if (existing) {
    // If ADMIN_PASSWORD is explicitly provided, keep bootstrap admin in sync with env.
    if (process.env.ADMIN_PASSWORD) {
      auth.setPassword(existing, ADMIN_PASSWORD);
      existing.updatedAt = new Date().toISOString();
      await store.upsertUser(existing);
      await auth.revokeAllForEmail(ADMIN_EMAIL);
      console.log('[auth] Synced admin password from ADMIN_PASSWORD env:', ADMIN_EMAIL);
    }
    return;
  }

  // If there is exactly one super_admin user with a legacy email, migrate it to the
  // configured email, preserving role/password. Legacy accounts are cleaned up below.
  const adminUsers = users.filter(u => u && u.role === 'super_admin');
  if (adminUsers.length === 1) {
    const legacy = adminUsers[0];
    legacy.email = ADMIN_EMAIL;
    legacy.updatedAt = new Date().toISOString();
    auth.setPassword(legacy, ADMIN_PASSWORD);
    await store.upsertUser(legacy);
    console.log('[auth] Migrated admin email to:', ADMIN_EMAIL);
    return;
  }

  // Otherwise create the configured admin (covers multiple pre-existing users).
  const user = {
    id: auth.randomId('USR'),
    email: ADMIN_EMAIL,
    name: 'Admin',
    role: 'super_admin',
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLoginAt: null,
    resetToken: null,
    resetExpiresAt: null,
    passwordChangedAt: null
  };
  auth.setPassword(user, ADMIN_PASSWORD);
  await store.upsertUser(user);
  console.log('[auth] Bootstrapped super_admin user:', ADMIN_EMAIL);
}

async function removeLegacyAdminUsers() {
  if (typeof store.listUsers !== 'function' || typeof store.deleteUser !== 'function') return;
  const users = await store.listUsers();
  const legacy = users.filter((u) => u && String(u.email || '').toLowerCase() === 'admin@asfinancial.in');
  for (const u of legacy) {
    await auth.revokeAllForEmail(u.email);
    await store.deleteUser(u.id);
    console.log('[auth] Removed legacy admin user:', u.email);
  }
}

function requestHeader(req, name) {
  if (!req) return '';
  if (typeof req.get === 'function') return String(req.get(name) || '');
  return String((req.headers && req.headers[name]) || '');
}

function verifiedClientIp(req) {
  if (CLIENT_IP_SECRET) {
    const ip = requestHeader(req, 'x-as-client-ip').slice(0, 80);
    const sig = requestHeader(req, 'x-as-client-ip-sig').slice(0, 130);
    if (ip && sig) {
      const expected = crypto.createHmac('sha256', CLIENT_IP_SECRET).update(ip).digest('hex');
      const supplied = Buffer.from(sig);
      const actual = Buffer.from(expected);
      if (supplied.length === actual.length && crypto.timingSafeEqual(supplied, actual)) return ip;
    }
  }
  return req && req.ip ? String(req.ip) : 'unknown';
}

function cookieSecure(req) {
  return Boolean(req.secure || (req.headers && req.headers['x-forwarded-proto'] === 'https') || IS_PRODUCTION);
}

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', TRUST_PROXY);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  const isPrivatePage = /^\/(?:admin|exploded)(?:\.html)?(?:\/|$)/i.test(req.path || '');
  const isGenericDetailTemplate = /^\/(?:loan-detail|lender-detail|guide|calculator)\.html$/i.test(req.path || '');
  if (isPrivatePage) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  } else if (isGenericDetailTemplate) {
    // These client-rendered templates do not emit unique server-side metadata yet.
    // Keep them out of the index while allowing crawlers to follow their links.
    res.setHeader('X-Robots-Tag', 'noindex, follow');
  }
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "form-action 'self'",
    "img-src 'self' data: https: blob:",
    "font-src 'self' data: https://fonts.gstatic.com https://fonts.googleapis.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "script-src 'self' https://cdnjs.cloudflare.com https://challenges.cloudflare.com https://www.googletagmanager.com https://www.google-analytics.com",
    "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com https://challenges.cloudflare.com https://www.google-analytics.com https://region1.google-analytics.com",
    "frame-src 'self' https://challenges.cloudflare.com https://www.google.com https://maps.google.com",
  ].join('; '));
  if (cookieSecure(req)) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

app.use(express.json({ limit: '10mb' }));

app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  const started = Date.now();
  res.on('finish', () => {
    console.log('[api]', req.method, req.originalUrl, res.statusCode, (Date.now() - started) + 'ms');
  });
  next();
});

const rateLimitFallback = new Map();
async function takeRateLimit(key, limit, windowMs) {
  const k = String(key || '').slice(0, 200);
  const lim = Math.max(1, Number(limit) || 1);
  const win = Math.max(1000, Number(windowMs) || 60000);
  if (store.takeRateLimit) {
    try { return await store.takeRateLimit(k, lim, win); } catch (e) { console.warn('[rate-limit] store fallback:', e.message); }
  }
  const now = Date.now();
  let rec = rateLimitFallback.get(k);
  if (!rec || rec.resetAt <= now) rec = { count: 0, resetAt: now + win };
  rec.count += 1;
  rateLimitFallback.set(k, rec);
  if (rateLimitFallback.size > 5000) {
    for (const [rk, rv] of rateLimitFallback) { if (rv.resetAt <= now) rateLimitFallback.delete(rk); }
    if (rateLimitFallback.size > 5000) rateLimitFallback.clear();
  }
  return { allowed: rec.count <= lim, count: rec.count, limit: lim, resetAt: rec.resetAt };
}

const ENQUIRY_LIMIT = 6;
const ENQUIRY_WINDOW_MS = 10 * 60 * 1000;

async function enquiryRateLimited(ip) {
  const r = await takeRateLimit('enquiry:' + (ip || 'unknown'), ENQUIRY_LIMIT, ENQUIRY_WINDOW_MS);
  return !r.allowed;
}

async function requireSession(req, res, next) {
  try {
    const session = await auth.read(auth.tokenFrom(req));
    if (!session) {
      res.status(401).json({ error: 'Please sign in again.' });
      return;
    }
    req.session = session;
    req.authToken = auth.tokenFrom(req);
    next();
  } catch (err) {
    next(err);
  }
}

function requireCsrf(req, res, next) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();
  const session = req.session;
  if (!session) {
    res.status(401).json({ error: 'Please sign in again.' });
    return;
  }
  const header = req.get('x-csrf-token') || req.get('x-xsrf-token') || '';
  if (!header || header !== session.csrfToken) {
    res.status(403).json({ error: 'Security check failed. Please refresh and sign in again.' });
    return;
  }
  next();
}

const ROLE_RANK = { advisor: 1, staff: 2, admin: 3, super_admin: 4 };

function roleAtLeast(role, minRole) {
  return (ROLE_RANK[role] || 0) >= (ROLE_RANK[minRole] || 99);
}

function requireRole(...roles) {
  const allowed = roles && roles.length ? roles : ['staff', 'admin', 'super_admin'];
  return (req, res, next) => {
    if (!req.session) {
      res.status(401).json({ error: 'Please sign in again.' });
      return;
    }
    const role = req.session.role || 'advisor';
    const ok = allowed.some((r) => role === r || roleAtLeast(role, r));
    if (!ok) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

let securitySaveTimer = null;

function pruneBucketMap(map, windowMs) {
  const now = Date.now();
  const w = windowMs || 15 * 60 * 1000;
  let changed = false;
  map.forEach((rec, key) => {
    const hits = Array.isArray(rec && rec.hits) ? rec.hits.filter((t) => now - Number(t) < w) : [];
    if (hits.length) { rec.hits = hits; } else { map.delete(key); changed = true; }
  });
  if (map.size > 5000) { map.clear(); changed = true; }
  return changed;
}

function serializeBucketMap(map, windowMs) {
  const now = Date.now();
  const w = windowMs || 15 * 60 * 1000;
  const out = {};
  map.forEach((rec, key) => {
    const hits = Array.isArray(rec && rec.hits) ? rec.hits.filter((t) => now - Number(t) < w).slice(-100) : [];
    if (hits.length) out[key] = { hits };
  });
  return out;
}

function loadBucketsFromState(state) {
  const sec = state && typeof state === 'object' ? state : {};
  const pw = sec.pwBuckets && typeof sec.pwBuckets === 'object' ? sec.pwBuckets : {};
  const enq = sec.enquiryBuckets && typeof sec.enquiryBuckets === 'object' ? sec.enquiryBuckets : {};
  Object.keys(pw).forEach((k) => { const hits = Array.isArray(pw[k] && pw[k].hits) ? pw[k].hits : []; if (hits.length) pwAttemptsByIp.set(k, { hits: hits.slice() }); });
  Object.keys(enq).forEach((k) => { const hits = Array.isArray(enq[k] && enq[k].hits) ? enq[k].hits : []; if (hits.length) enquiriesByIp.set(k, hits.slice()); });
  pruneBucketMap(pwAttemptsByIp, 15 * 60 * 1000);
  pruneBucketMap(enquiriesByIp, ENQUIRY_WINDOW_MS);
}

async function persistSecurityNow() {
  if (!store || typeof store.getSecurityState !== 'function' || typeof store.setSecurityState !== 'function') return;
  try {
    pruneBucketMap(pwAttemptsByIp, 15 * 60 * 1000);
    pruneBucketMap(enquiriesByIp, ENQUIRY_WINDOW_MS);
    const state = await store.getSecurityState() || {};
    state.pwBuckets = serializeBucketMap(pwAttemptsByIp, 15 * 60 * 1000);
    state.enquiryBuckets = serializeBucketMap(enquiriesByIp, ENQUIRY_WINDOW_MS);
    state.savedAt = Date.now();
    await store.setSecurityState(state);
  } catch (err) {
    console.warn('[security] persist failed:', err && err.message ? err.message : err);
  }
}

function scheduleSecurityPersist(immediate) {
  if (!store || typeof store.setSecurityState !== 'function') return;
  if (immediate) {
    if (securitySaveTimer) { clearTimeout(securitySaveTimer); securitySaveTimer = null; }
    Promise.resolve(persistSecurityNow()).catch(() => {});
    return;
  }
  if (securitySaveTimer) return;
  securitySaveTimer = setTimeout(() => {
    securitySaveTimer = null;
    Promise.resolve(persistSecurityNow()).catch(() => {});
  }, 3000);
  if (securitySaveTimer.unref) securitySaveTimer.unref();
}

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function audit(req, entry) {
  if (!store || typeof store.addAudit !== 'function') return;
  const session = req && req.session ? req.session : null;
  const payload = Object.assign({
    at: new Date().toISOString(),
    actorEmail: session ? (session.email || '') : '',
    actorUserId: session ? (session.userId || null) : null,
    actorRole: session ? (session.role || '') : '',
    ip: req ? verifiedClientIp(req) : '',
    targetType: '',
    targetId: '',
    summary: '',
    meta: {}
  }, entry || {});
  Promise.resolve(store.addAudit(payload)).catch((err) => {
    console.warn('[audit] failed:', err && err.message ? err.message : err);
  });
}

/* --------------------------- notification generation gate (H1) */
// Reminder derivation scans enquiries/leads. Refreshing the admin UI must not
// trigger a full scan: generation runs once per interval, on a dirty write, on
// a Kolkata calendar-day change, or on an explicit ?refresh=1 request.
const NOTIFICATION_SYNC_TTL_MS = Math.max(30000, Number(process.env.NOTIFICATION_SYNC_TTL_MS) || 120000);
const notificationSync = {
  dirty: true,
  key: '',
  date: '',
  nextAt: 0,
  promise: null,
  lastReason: 'initial'
};

function markNotificationDataDirty(reason) {
  notificationSync.dirty = true;
  notificationSync.lastReason = String(reason || 'changed').slice(0, 60);
}

function notificationSyncDue(tableReady) {
  const key = tableReady ? 'postgres' : 'json';
  const today = kolkataDateISO(new Date());
  return notificationSync.dirty
    || notificationSync.key !== key
    || notificationSync.date !== today
    || Date.now() >= notificationSync.nextAt;
}

async function refreshNotificationData(tableReady, force) {
  if (force) markNotificationDataDirty('explicit-refresh');
  const today = kolkataDateISO(new Date());
  const key = tableReady ? 'postgres' : 'json';

  // Concurrent requests share one generation pass instead of racing scans.
  if (notificationSync.promise) {
    try { await notificationSync.promise; } catch (_) {}
  }
  if (!force && !notificationSyncDue(tableReady)) {
    return { ran: false, reason: 'fresh', tableReady };
  }

  const run = async () => {
    // Recheck after awaiting an in-flight pass; another request may have done it.
    if (!force && !notificationSyncDue(tableReady)) return false;
    let effectiveTableReady = !!tableReady;
    try {
      const next7 = addDaysISO(today, 7);
      if (effectiveTableReady && typeof store.syncFollowupReminders === 'function') {
        await store.syncFollowupReminders({ today, next7 });
      }
      if (effectiveTableReady && typeof store.notificationsTableReady === 'function') {
        effectiveTableReady = !!(await store.notificationsTableReady());
      }
      await ensureLeadReminderNotifications({ table: effectiveTableReady });
      notificationSync.dirty = false;
      notificationSync.key = key;
      notificationSync.date = today;
      notificationSync.nextAt = Date.now() + NOTIFICATION_SYNC_TTL_MS;
      notificationSync.lastReason = force ? 'forced' : 'ran';
      return true;
    } catch (e) {
      console.warn('[notifications] generation failed:', e && e.message ? e.message : e);
      // Keep the work dirty; retry on the next request after a short backoff.
      notificationSync.nextAt = Date.now() + 15000;
      notificationSync.lastReason = 'failed';
      return false;
    }
  };

  notificationSync.promise = run().finally(() => { notificationSync.promise = null; });
  const ran = await notificationSync.promise;
  return { ran, reason: ran ? (force ? 'forced' : 'ran') : 'failed', tableReady };
}

/* ------------------------------------------------------------------ api */

app.get('/api/health', (req, res) => {
  const desc = typeof store.describe === 'function' ? store.describe() : { backend: store.BACKEND || 'unknown' };
  res.json({ ok: true, service: 'as-financial', backend: desc.backend, time: new Date().toISOString() });
});

app.post('/api/login', asyncRoute(async (req, res) => {
  const ip = verifiedClientIp(req);
  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  const acctKey = email ? ('acct:' + email) : '';
  const ipRl = await takeRateLimit('login:ip:' + ip, 20, 15 * 60 * 1000);
  const acctRl = acctKey ? await takeRateLimit('login:' + acctKey, 10, 15 * 60 * 1000) : { allowed: true };
  if (!ipRl.allowed || !acctRl.allowed || auth.tooManyAttempts(ip) || (acctKey && auth.tooManyAttempts(acctKey))) {
    audit(req, { type: 'auth.login_rate_limited', actorEmail: email, summary: 'Login rate limited', meta: { ip } });
    res.status(429).json({ error: 'Too many attempts. Please try again in a few minutes.' });
    return;
  }

  const password = String((req.body && req.body.password) || '');

  let user = null;
  if (store.findUserByEmail) user = await store.findUserByEmail(email);

  // Backward compat: if store has no user but env bootstrap would match (edge case before bootstrap ran)
  if (!user && email === ADMIN_EMAIL && auth.verifyPassword(auth.createCredential(ADMIN_EMAIL, ADMIN_PASSWORD), password)) {
    // ensure bootstrap exists
    await ensureBootstrapUser();
    user = await store.findUserByEmail(email);
  }

  const ok = user && user.active !== false && auth.verifyPassword(user, password);
  if (!ok) {
    auth.noteFailedAttempt(ip);
    if (acctKey) auth.noteFailedAttempt(acctKey);
    audit(req, { type: 'auth.login_failed', actorEmail: email, summary: 'Login failed', meta: { reason: user ? (user.active === false ? 'inactive' : 'bad_password') : 'unknown_user' } });
    res.status(401).json({ error: 'Those details do not match our records.' });
    return;
  }

  auth.clearAttempts(ip);
  if (acctKey) auth.clearAttempts(acctKey);
  user.lastLoginAt = new Date().toISOString();
  if (store.upsertUser) await store.upsertUser(user);

  const issued = await auth.issue(user.email, user.role || 'admin', {
    userId: user.id,
    ip,
    userAgent: req.get('user-agent') || ''
  });
  audit(req, { type: 'auth.login', actorEmail: user.email, actorUserId: user.id, actorRole: user.role || 'admin', summary: 'User signed in', targetType: 'user', targetId: user.id });
  res.setHeader('Set-Cookie', auth.cookieHeader(issued.token, { maxAgeMs: auth.SESSION_TTL_MS, secure: cookieSecure(req) }));
  const pub = auth.publicUser ? auth.publicUser(user) : { email: user.email, role: user.role };
  res.json(Object.assign({ ok: true, csrfToken: issued.csrfToken, expiresIn: auth.SESSION_TTL_MS }, pub));
}));

app.post('/api/logout', requireSession, requireCsrf, asyncRoute(async (req, res) => {
  audit(req, { type: 'auth.logout', summary: 'User signed out', targetType: 'user', targetId: req.session.userId || '' });
  await auth.revoke(auth.tokenFrom(req));
  res.setHeader('Set-Cookie', auth.clearCookieHeader(cookieSecure(req)));
  res.json({ ok: true });
}));

app.get('/api/session', asyncRoute(async (req, res) => {
  const session = await auth.read(auth.tokenFrom(req));
  if (!session) {
    res.status(401).json({ error: 'Not signed in.' });
    return;
  }
  let user = null;
  if (session.userId && store.findUserById) user = await store.findUserById(session.userId);
  if (!user && store.findUserByEmail) user = await store.findUserByEmail(session.email);
  res.json({
    sessionId: session.id || null,
    email: session.email,
    role: session.role || 'admin',
    userId: session.userId || (user && user.id) || null,
    name: user ? (user.name || '') : '',
    csrfToken: session.csrfToken || '',
    expiresAt: new Date(session.expiresAt).toISOString()
  });
}));

// Admin session probe: 200 with signedIn flag so the frontend can confirm
// session state without turning a 401 race into a hard sign-out.
app.get('/api/admin/session-status', asyncRoute(async (req, res) => {
  const session = await auth.read(auth.tokenFrom(req));
  if (!session) {
    res.json({ signedIn: false });
    return;
  }
  let user = null;
  if (session.userId && store.findUserById) user = await store.findUserById(session.userId);
  if (!user && store.findUserByEmail) user = await store.findUserByEmail(session.email);
  res.json({
    signedIn: true,
    sessionId: session.id || null,
    email: session.email,
    role: session.role || 'admin',
    userId: session.userId || (user && user.id) || null,
    name: user ? (user.name || '') : '',
    csrfToken: session.csrfToken || '',
    expiresAt: new Date(session.expiresAt).toISOString()
  });
}));

function partnerCategory(type) {
  const t = String(type || '').toLowerCase();
  if (t.includes('public')) return 'psu';
  if (t.includes('private')) return 'private';
  return 'nbfc';
}

function partnerToLender(p) {
  const name = String((p && p.name) || '').trim();
  if (!name) return null;
  const rateNum = Number(p && p.rate);
  const displayRate = String((p && p.interestRate) || '').trim() || (Number.isFinite(rateNum) && rateNum > 0 ? (rateNum.toFixed(2).replace(/\.00$/, '') + '% p.a. onwards*') : 'Indicative*');
  return {
    n: name,
    c: partnerCategory(p && p.type),
    logo: String((p && p.logo) || '').trim(),
    r: displayRate,
    t: String((p && p.tenure) || '').trim() || 'As per lender*',
    amt: String((p && p.amount) || '').trim() || 'As per profile & product*',
    fee: String((p && p.fee) || '').trim() || 'As per lender schedule*',
    b: Array.isArray(p && p.benefits) ? p.benefits.filter(Boolean).slice(0, 8) : [],
    p: Array.isArray(p && p.products) ? p.products.filter(Boolean).slice(0, 12) : [],
    active: p ? p.active !== false : true,
    published: true,
    source: 'partner'
  };
}

function mergeLendersWithPartners(contentLenders, adminPartners, includeInactive) {
  const out = [];
  const seen = new Set();
  const push = (item) => {
    if (!item) return;
    const name = String(item.n || item.name || '').trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    // Overlay Ambak-synced rate when available (admin cannot override synced rate).
    const ambakRate = ambakRates.getRate(item);
    const ambakHasData = (typeof ambakRates.meta === 'function' ? (ambakRates.meta().count || 0) : 0) > 0;
    if (ambakRate) {
      out.push(Object.assign({}, item, { rate: ambakRate, r: ambakRate, rateSource: 'ambak', rateLocked: true }));
      return;
    }
    // When Ambak has synced data, show only Ambak-matched lenders (no extra/manual entries).
    if (ambakHasData) return;
    out.push(Object.assign({}, item, { rateSource: item.rateSource || 'static', rateLocked: false }));
  };
  (Array.isArray(contentLenders) ? contentLenders : []).forEach((l) => {
    if (!includeInactive && (l.active === false || l.published === false)) return;
    push(l);
  });
  (Array.isArray(adminPartners) ? adminPartners : []).forEach((p) => {
    if (!includeInactive && p && p.active === false) return;
    push(partnerToLender(p));
  });
  return out;
}

function productSlug(value) {
  return String(value || '').toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 80);
}

// Products live in the admin collection. Public callers receive only the
// fields needed by the existing cards/detail pages, and only visible records.
function publicProduct(raw, index) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const name = validate.text(raw.name || raw.title, 100, { label: 'product name' });
  if (!name) return null;
  return {
    id: validate.text(raw.id, 40) || 'PRD-' + (index + 1),
    name,
    title: name,
    shortTitle: name,
    slug: validate.text(raw.slug, 80) || productSlug(name),
    category: validate.text(raw.category, 60),
    rate: Number(raw.rate) > 0 ? Number(raw.rate) : 0,
    maxAmount: Number(raw.maxAmount) > 0 ? Number(raw.maxAmount) : 0,
    tenure: validate.text(raw.tenure, 80),
    icon: validate.text(raw.icon, 40),
    description: validate.text(raw.description, 600),
    visible: true,
    published: true,
    source: 'admin'
  };
}

app.get('/api/content', asyncRoute(async (req, res) => {
  const session = await auth.read(auth.tokenFrom(req));
  const wantsAdmin = req.query.scope === 'admin';
  const canViewAdmin = Boolean(session) && roleAtLeast(session.role || 'advisor', 'staff');
  const admin = wantsAdmin && canViewAdmin;
  const content = await store.content();
  const stats = await store.stats();
  const adminData = await store.adminData();
  const lenders = mergeLendersWithPartners(content.lenders || [], adminData.partners || [], admin);
  const allProducts = Array.isArray(adminData.products) ? adminData.products : [];
  const visibleProducts = allProducts
    .filter((item) => item && item.visible !== false && item.published !== false)
    .map(publicProduct)
    .filter(Boolean);
  const testimonials = Array.isArray(content.testimonials) ? content.testimonials : [];
  const gallery = Array.isArray(content.gallery) ? content.gallery : [];
  const posts = Array.isArray(content.posts) ? content.posts : [];
  const jobs = Array.isArray(content.jobs) ? content.jobs : [];
  const images = content.images && typeof content.images === 'object' && !Array.isArray(content.images) ? content.images : {};
  const noticeRaw = content.notice;
  const notice = Array.isArray(noticeRaw) ? noticeRaw : (noticeRaw && typeof noticeRaw === 'object' ? [noticeRaw] : []);
  const publicLenders = admin ? lenders : lenders.filter((item) => item && item.active !== false && item.published !== false);
  const publicJobs = admin ? jobs : jobs.filter((item) => item && item.published && item.active !== false);

  res.json({
    scope: admin ? 'admin' : 'public',
    updatedAt: stats.updatedAt,
    // Counts make the publish boundary explicit without sending draft bodies to
    // public callers. Only authenticated staff receive draft counts.
    publishedCounts: {
      testimonials: testimonials.filter((item) => item && item.published).length,
      gallery: gallery.length,
      posts: posts.filter((item) => item && item.published).length,
      jobs: publicJobs.length,
      lenders: publicLenders.length,
      products: visibleProducts.length,
      images: Object.keys(images).length
    },
    ...(admin ? {
      draftCounts: {
        testimonials: testimonials.filter((item) => item && !item.published).length,
        posts: posts.filter((item) => item && !item.published).length,
        jobs: jobs.filter((item) => item && (!item.published || item.active === false)).length,
        products: allProducts.filter((item) => item && (item.visible === false || item.published === false)).length
      }
    } : {}),
    testimonials: admin ? testimonials : testimonials.filter((item) => item && item.published),
    gallery,
    posts: admin ? posts : posts.filter((item) => item && item.published),
    jobs: publicJobs,
    lenders: publicLenders,
    rateMeta: ambakRates.meta(),
    images,
    notice,
    products: admin ? allProducts : visibleProducts
  });
}));

const READ_ONLY_CONTENT_SECTIONS = new Set(['lenders']);

app.put('/api/content/:section', requireSession, requireRole('staff', 'admin', 'super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  const section = String(req.params.section || '').toLowerCase();
  if (READ_ONLY_CONTENT_SECTIONS.has(section)) {
    audit(req, { type: 'content.write_blocked', summary: 'Blocked content modification: ' + section, targetType: 'content', targetId: section, meta: { section, reason: 'read_only' } });
    return res.status(403).json({ ok: false, error: 'Lender content is read-only and cannot be modified through the Admin Portal.' });
  }
  const value = validate.content(section, req.body);
  await store.setSection(section, value);
  const stats = await store.stats();
  const count = Array.isArray(value) ? value.length : Object.keys(value).length;
  audit(req, { type: 'content.published', summary: 'Published content: ' + section, targetType: 'content', targetId: section, meta: { section, count } });
  res.json({ ok: true, section, count, updatedAt: stats.updatedAt });
}));

async function verifyTurnstile(token, ip) {
  const secret = String(process.env.TURNSTILE_SECRET_KEY || '').trim();
  if (!secret) return { ok: true, skipped: true };
  const t = String(token || '').trim();
  if (!t) return { ok: false, error: 'Verification check is required. Please try again.' };
  try {
    const body = new URLSearchParams();
    body.set('secret', secret);
    body.set('response', t);
    if (ip) body.set('remoteip', String(ip));
    const ctrl = (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(8000) : undefined;
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: ctrl
    });
    const data = await r.json().catch(() => ({}));
    if (r.ok && data && data.success === true) return { ok: true };
    return { ok: false, error: 'Verification failed. Please refresh and try again.' };
  } catch (e) {
    console.warn('[turnstile] verify failed:', e && e.message ? e.message : e);
    return { ok: false, error: 'Verification could not be completed. Please try again.' };
  }
}

app.post('/api/enquiries', asyncRoute(async (req, res) => {
  const ip = verifiedClientIp(req);
  if (await enquiryRateLimited(ip)) {
    res.status(429).json({ error: 'Too many enquiries from this connection. Please call us instead.' });
    return;
  }

  const turnstile = await verifyTurnstile(req.body && req.body.turnstileToken, ip);
  if (!turnstile.ok) {
    res.status(400).json({ error: turnstile.error || 'Verification failed.' });
    return;
  }

  const data = validate.enquiry(req.body);
  if (!data) {
    res.status(201).json({ ok: true, id: null });
    return;
  }

  // Server-side duplicate guard: a repeated submissionId (retry/double-submit of
  // the same form) returns the original lead. Distinct submissions are never
  // merged, even from the same phone number.
  let recent = [];
  try {
    const listed = await store.listEnquiries();
    recent = Array.isArray(listed) ? listed : [];
  } catch (e) {
    console.warn('[enquiry] duplicate check failed:', e && e.message ? e.message : e);
    recent = [];
  }
  try {
    const incomingSubmission = String(data.submissionId || '').trim();
    const dup = incomingSubmission ? recent.find((e) => {
      if (!e) return false;
      const existingSubmission = String(e.submissionId || (e.payload && e.payload.submissionId) || '').trim();
      return existingSubmission && incomingSubmission === existingSubmission;
    }) : null;
    if (dup) {
      res.status(200).json({ ok: true, id: dup.id, duplicate: true });
      return;
    }
  } catch (e) {
    console.warn('[enquiry] duplicate check failed:', e && e.message ? e.message : e);
  }

  let enquiryId = 'ENQ-' + Date.now().toString(36).toUpperCase();
  const existingIds = new Set((Array.isArray(recent) ? recent : []).map((e) => String(e && e.id || '')));
  while (existingIds.has(enquiryId)) {
    enquiryId = 'ENQ-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  const enquiry = Object.assign(
    {
      id: enquiryId,
      receivedAt: new Date().toISOString(),
      handled: false,
      status: 'New',
      followUpDate: '',
      internalNotes: [],
      consent: true,
      consentAt: data.consentAt || new Date().toISOString(),
      submissionId: data.submissionId || ''
    },
    data
  );

  const existingById = typeof store.findEnquiry === 'function' ? await store.findEnquiry(enquiry.id) : null;
  if (existingById) {
    res.status(409).json({ error: 'Duplicate enquiry ID. Please try again.' });
    return;
  }

  await store.addEnquiry(enquiry);
  markNotificationDataDirty('enquiry-created');
  console.log('[enquiry]', enquiry.id, enquiry.product || 'General');
  audit(req, { type: 'enquiry.created', actorEmail: '', summary: 'Website enquiry received: ' + (enquiry.product || 'General'), targetType: 'enquiry', targetId: enquiry.id, meta: { product: enquiry.product || '', source: enquiry.source || '', city: enquiry.city || '' } });

  // Create an in-app notification for staff (best-effort).
  try {
    const note = {
      id: 'NTF-' + Date.now().toString(36).toUpperCase(),
      type: 'enquiry.new',
      title: 'New enquiry received',
      message: [enquiry.name, enquiry.phone, enquiry.product].filter(Boolean).join(' • ').slice(0, 240),
      targetType: 'enquiry',
      targetId: enquiry.id,
      read: false,
      createdAt: enquiry.receivedAt
    };
    let stored = false;
    try {
      const tableReady = store.notificationsTableReady ? await store.notificationsTableReady() : false;
      if (tableReady && typeof store.insertNotificationIdempotent === 'function') {
        await store.insertNotificationIdempotent(Object.assign({}, note, { dedupeKey: 'enquiry:' + enquiry.id }));
        // A null result means the row already existed (idempotent conflict), which is success.
        stored = true;
      }
    } catch (e) {
      console.warn('[notify] table insert failed, using JSON store:', e && e.message ? e.message : e);
    }
    if (!stored && store.adminData && store.setAdminCollection) {
      const admin = await store.adminData();
      const notifications = Array.isArray(admin.notifications) ? admin.notifications.slice() : [];
      notifications.unshift(note);
      await store.setAdminCollection('notifications', trimNotificationHistory(notifications));
    }
  } catch (e) {
    console.warn('[notify] failed to create enquiry notification:', e && e.message ? e.message : e);
  }

  // Best-effort WhatsApp notification to admin (never blocks enquiry response).
  Promise.resolve(whatsapp.sendEnquiryNotification(enquiry)).catch((e) => {
    console.warn('[whatsapp] enquiry notification failed:', e && e.message ? e.message : e);
  });

  // Best-effort email notifications (admin + customer confirmation). Never blocks enquiry response.
  Promise.resolve(notifyEmail.sendEnquiryNotifications(enquiry)).catch((e) => {
    console.warn('[email] enquiry notification failed:', e && e.message ? e.message : e);
  });

  res.status(201).json({ ok: true, id: enquiry.id });
}));

app.get('/api/enquiries', requireSession, requireRole('advisor', 'staff', 'admin', 'super_admin'), asyncRoute(async (req, res) => {
  let enquiries = await store.listEnquiries();
  const stats = await store.stats();

  const q = validate.text(req.query.q, 120).toLowerCase();
  const handled = typeof req.query.handled === 'string' ? req.query.handled.toLowerCase() : '';
  const status = validate.text(req.query.status, 40);
  const product = validate.text(req.query.product, 80).toLowerCase();
  const sort = validate.text(req.query.sort, 30).toLowerCase() || 'receivedat';
  const order = validate.text(req.query.order, 4).toLowerCase() === 'asc' ? 'asc' : 'desc';

  if (handled === 'true' || handled === 'false') {
    const want = handled === 'true';
    enquiries = enquiries.filter((e) => Boolean(e && e.handled) === want);
  }
  if (status) {
    enquiries = enquiries.filter((e) => String(e && e.status || (e && e.handled ? 'Contacted' : 'New')) === status);
  }
  if (product) {
    enquiries = enquiries.filter((e) => String(e && e.product || '').toLowerCase() === product);
  }
  if (q) {
    enquiries = enquiries.filter((e) => {
      const hay = [e && e.id, e && e.name, e && e.phone, e && e.email, e && e.product, e && e.city, e && e.message, e && e.source, e && e.status]
        .filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  enquiries.sort((a, b) => {
    let av = 0; let bv = 0;
    if (sort === 'name') { av = String(a && a.name || '').toLowerCase(); bv = String(b && b.name || '').toLowerCase(); }
    else if (sort === 'status') { av = String(a && a.status || '').toLowerCase(); bv = String(b && b.status || '').toLowerCase(); }
    else if (sort === 'product') { av = String(a && a.product || '').toLowerCase(); bv = String(b && b.product || '').toLowerCase(); }
    else { av = Date.parse(a && a.receivedAt || 0) || 0; bv = Date.parse(b && b.receivedAt || 0) || 0; }
    if (av < bv) return order === 'asc' ? -1 : 1;
    if (av > bv) return order === 'asc' ? 1 : -1;
    return 0;
  });

  const total = enquiries.length;
  const hasLimit = req.query.limit !== undefined || req.query.offset !== undefined || req.query.page !== undefined;
  let limit = Number(req.query.limit);
  if (!Number.isFinite(limit) || limit <= 0) limit = hasLimit ? 50 : total || 0;
  limit = Math.max(1, Math.min(limit, 500));
  let offset = Number(req.query.offset);
  if (!Number.isFinite(offset) || offset < 0) {
    const page = Number(req.query.page);
    offset = Number.isFinite(page) && page > 0 ? Math.floor((page - 1) * limit) : 0;
  }
  offset = Math.max(0, Math.floor(offset));
  const paged = hasLimit ? enquiries.slice(offset, offset + limit) : enquiries;

  res.json({ enquiries: paged, total, count: paged.length, limit: hasLimit ? limit : total, offset: hasLimit ? offset : 0, stats });
}));

app.patch('/api/enquiries/:id', requireSession, requireRole('advisor', 'staff', 'admin', 'super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  const id = String(req.params.id);
  let current = await store.findEnquiry ? await store.findEnquiry(id) : null;
  let leadCollectionFallback = false;
  let adminData = null;
  let adminLeads = null;
  if (!current && store.adminData) {
    adminData = await store.adminData();
    adminLeads = Array.isArray(adminData && adminData.leads) ? adminData.leads : [];
    current = adminLeads.find(l => l && String(l.id) === id) || null;
    if (current) leadCollectionFallback = true;
  }
  if (!current) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  const allowedStatus = new Set(['New', 'Contacted', 'In Progress', 'Approved', 'Rejected', 'Accepted', 'Qualified', 'Documents', 'Sanctioned', 'Disbursed', 'Declined', 'Lost']);
  if (req.body && req.body.status !== undefined && !allowedStatus.has(String(req.body.status).trim())) {
    res.status(400).json({ error: 'Unsupported enquiry status.' });
    return;
  }
  const patch = validate.enquiryPatch(req.body);
  if (Object.prototype.hasOwnProperty.call(patch, 'status')) {
    patch.status = String(patch.status).trim();
    if (!Object.prototype.hasOwnProperty.call(patch, 'handled')) patch.handled = patch.status !== 'New';
  }
  if (req.body && typeof req.body.handled === 'boolean') patch.handled = req.body.handled;
  if (req.body && typeof req.body.internalNote === 'string') {
    const t = validate.text(req.body.internalNote, 1000);
    if (t) patch.internalNote = { at: new Date().toISOString(), by: (req.session && req.session.name) || (req.session && req.session.email) || 'Admin', text: t };
  }
  const actor = (req.session && req.session.name) || (req.session && req.session.email) || 'Admin';
  const activityId = validate.text(req.body && req.body.activityId, 80).replace(/[^A-Za-z0-9_-]/g, '');
  const nowIso = new Date().toISOString();

  if (req.body && typeof req.body.followUpCompleted === 'boolean') {
    if (req.body.followUpCompleted) {
      if (!current.followUpCompletedAt) {
        patch.followUpCompletedAt = nowIso;
        patch.followUpActivityEntry = { id: activityId || ('fu-done-' + id + '-' + nowIso), at: nowIso, by: actor, type: 'follow_up_completed', detail: 'Follow-up marked completed' };
      }
    } else if (current.followUpCompletedAt) {
      patch.followUpCompletedAt = '';
      patch.followUpActivityEntry = { id: activityId || ('fu-reopen-' + id + '-' + nowIso), at: nowIso, by: actor, type: 'follow_up_reopened', detail: 'Follow-up reopened' };
    }
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'followUpDate')) {
    const prev = String(current.followUpDate || '').slice(0, 10);
    const nextDate = String(patch.followUpDate || '').slice(0, 10);
    if (prev !== nextDate) {
      patch.followUpActivityEntry = {
        id: activityId || ('fu-resched-' + id + '-' + prev + '-' + nextDate),
        at: nowIso,
        by: actor,
        type: prev ? 'follow_up_rescheduled' : 'follow_up_scheduled',
        detail: prev ? ('Rescheduled from ' + prev + ' to ' + (nextDate || 'none')) : ('Follow-up scheduled for ' + nextDate),
        from: prev,
        to: nextDate
      };
      if (nextDate && current.followUpCompletedAt && !Object.prototype.hasOwnProperty.call(patch, 'followUpCompletedAt')) {
        patch.followUpCompletedAt = '';
      }
    }
  }

  let updated = null;
  if (leadCollectionFallback) {
    const items = Array.isArray(adminLeads) ? adminLeads.slice() : [];
    const idx = items.findIndex(l => l && String(l.id) === id);
    if (idx < 0) { res.status(404).json({ error: 'Enquiry not found.' }); return; }
    const next = Object.assign({}, items[idx], patch || {});
    // normalize notes if internalNote was added
    if (patch && patch.internalNote) {
      const notes = Array.isArray(next.internalNotes) ? next.internalNotes.slice() : [];
      notes.push(patch.internalNote);
      if (notes.length > 100) notes.splice(0, notes.length - 100);
      next.internalNotes = notes;
      delete next.internalNote;
    }
    // apply follow-up activity entry
    if (patch && patch.followUpActivityEntry) {
      const acts = Array.isArray(next.followUpActivity) ? next.followUpActivity.slice() : [];
      acts.push(patch.followUpActivityEntry);
      if (acts.length > 200) acts.splice(0, acts.length - 200);
      next.followUpActivity = acts;
      delete next.followUpActivityEntry;
    }
    next.updatedAt = new Date().toISOString();
    items[idx] = next;
    await store.setAdminCollection('leads', items);
    updated = next;
  } else {
    updated = await store.updateEnquiry(id, patch);
  }
  if (!updated) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'followUpDate') || Object.prototype.hasOwnProperty.call(patch, 'followUpCompletedAt')) {
    markNotificationDataDirty('enquiry-follow-up-changed');
  }
  audit(req, { type: 'enquiry.updated', summary: 'Enquiry updated: ' + id, targetType: 'enquiry', targetId: id, meta: { fields: Object.keys(patch), status: patch.status, handled: patch.handled, followUpDate: patch.followUpDate } });
  res.json({ ok: true, enquiry: updated });
}));

app.delete('/api/enquiries/:id', requireSession, requireRole('staff', 'admin', 'super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  const id = String(req.params.id);
  const removed = await store.removeEnquiry(id);
  if (!removed) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  markNotificationDataDirty('enquiry-deleted');
  audit(req, { type: 'enquiry.deleted', summary: 'Enquiry deleted: ' + id, targetType: 'enquiry', targetId: id });
  res.json({ ok: true });
}));

function kolkataDateISO(d) {
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(dt);
  const map = {};
  parts.forEach(p => { if (p.type !== 'literal') map[p.type] = p.value; });
  return (map.year && map.month && map.day) ? (map.year + '-' + map.month + '-' + map.day) : '';
}
function addDaysISO(iso, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return '';
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
  return dt.toISOString().slice(0, 10);
}
function followUpBucket(e, today) {
  const completed = !!(e && e.followUpCompletedAt);
  const date = String(e && e.followUpDate || '').slice(0, 10);
  if (completed) return 'completed';
  if (!date) return 'none';
  if (date < today) return 'overdue';
  if (date === today) return 'today';
  const end = addDaysISO(today, 7);
  if (date > today && date <= end) return 'upcoming';
  return 'scheduled';
}

async function loadFollowUpSource(store) {
  const enquiries = await store.listEnquiries();
  let adminLeads = [];
  try {
    const admin = store.adminData ? await store.adminData() : null;
    adminLeads = Array.isArray(admin && admin.leads) ? admin.leads : [];
  } catch (e) { adminLeads = []; }
  const seen = new Set();
  const merged = [];
  const push = (item) => {
    if (!item) return;
    const id = String(item.id || '');
    if (id && seen.has(id)) return;
    if (id) seen.add(id);
    const type = String(item.enquiryType || item.type || '').toLowerCase();
    const source = String(item.source || '').toLowerCase();
    if (type === 'career' || source.indexOf('career') !== -1) return;
    merged.push(item);
  };
  (Array.isArray(enquiries) ? enquiries : []).forEach(push);
  adminLeads.forEach(push);
  return merged;
}

app.get('/api/follow-ups/summary', requireSession, requireRole('advisor', 'staff', 'admin', 'super_admin'), asyncRoute(async (req, res) => {
  const items = await loadFollowUpSource(store);
  const today = kolkataDateISO(new Date());
  const counts = { today: 0, upcoming: 0, overdue: 0, completed: 0, total: 0 };
  (Array.isArray(items) ? items : []).forEach(e => {
    const b = followUpBucket(e, today);
    if (b === 'today') counts.today++;
    else if (b === 'upcoming') counts.upcoming++;
    else if (b === 'overdue') counts.overdue++;
    else if (b === 'completed') counts.completed++;
    if (b !== 'none') counts.total++;
  });
  res.json({ ok: true, today, counts });
}));

app.get('/api/follow-ups', requireSession, requireRole('advisor', 'staff', 'admin', 'super_admin'), asyncRoute(async (req, res) => {
  const today = kolkataDateISO(new Date());
  const q = validate.text(req.query.q, 120).toLowerCase();
  const status = validate.text(req.query.status, 40);
  const bucketRaw = validate.text(req.query.bucket, 20).toLowerCase();
  const bucket = ['today', 'tomorrow', 'next7', 'upcoming', 'next30', 'overdue', 'completed', 'scheduled', 'all', ''].includes(bucketRaw) ? (bucketRaw || 'all') : 'all';
  const from = validate.text(req.query.from, 10);
  const to = validate.text(req.query.to, 10);
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
  if (from && !isDate(from)) return res.status(400).json({ error: 'Invalid start date.' });
  if (to && !isDate(to)) return res.status(400).json({ error: 'Invalid end date.' });
  if (from && to && from > to) return res.status(400).json({ error: 'Start date must be before or equal to end date.' });
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.max(1, Math.min(100, Number(req.query.pageSize) || 20));

  const opts = { today, q, status, bucket, from: isDate(from) ? from : '', to: isDate(to) ? to : '', page, pageSize };

  // Always use merged in-memory source so admin-lead follow-ups are included (data size is small).
  const all = await loadFollowUpSource(store);
  let items = (Array.isArray(all) ? all : []).map(e => Object.assign({}, e, { followUpBucket: followUpBucket(e, today) })).filter(e => e.followUpBucket !== 'none');
  if (bucket === 'tomorrow') items = items.filter(e => !e.followUpCompletedAt && String(e.followUpDate || '').slice(0, 10) === addDaysISO(today, 1));
  else if (bucket === 'next7' || bucket === 'upcoming') items = items.filter(e => !e.followUpCompletedAt && String(e.followUpDate || '').slice(0, 10) > today && String(e.followUpDate || '').slice(0, 10) <= addDaysISO(today, 7));
  else if (bucket === 'next30') items = items.filter(e => !e.followUpCompletedAt && String(e.followUpDate || '').slice(0, 10) > today && String(e.followUpDate || '').slice(0, 10) <= addDaysISO(today, 30));
  else if (bucket && bucket !== 'all') items = items.filter(e => e.followUpBucket === bucket);
  if (status) items = items.filter(e => String(e.status || '') === status);
  if (opts.from) items = items.filter(e => String(e.followUpDate || '').slice(0, 10) >= opts.from);
  if (opts.to) items = items.filter(e => String(e.followUpDate || '').slice(0, 10) <= opts.to);
  if (q) items = items.filter(e => [e.id, e.name, e.phone, e.email, e.product, e.status].filter(Boolean).join(' ').toLowerCase().includes(q));
  items.sort((a, b) => { const ad = String(a.followUpDate || '9999-99-99'); const bd = String(b.followUpDate || '9999-99-99'); if (ad < bd) return -1; if (ad > bd) return 1; return String(b.receivedAt || b.createdAt || '').localeCompare(String(a.receivedAt || a.createdAt || '')); });
  const total = items.length;
  const offset = (page - 1) * pageSize;
  const result = { items: items.slice(offset, offset + pageSize), total, page, pageSize };

  const counts = { today: 0, upcoming: 0, overdue: 0, completed: 0, total: 0 };
  (Array.isArray(all) ? all : []).forEach(e => {
    const b = followUpBucket(e, today);
    if (counts[b] !== undefined) counts[b]++;
    if (b !== 'none') counts.total++;
  });

  res.json({ ok: true, today, counts, items: result.items || [], total: result.total || 0, page: result.page || page, pageSize: result.pageSize || pageSize });
}));

app.get('/api/admin/store', requireSession, requireRole('staff', 'admin', 'super_admin'), asyncRoute(async (req, res) => {
  const admin = await store.adminData();
  const stats = await store.stats();
  res.json({
    ok: true,
    updatedAt: stats.updatedAt,
    leads: admin.leads || [],
    applications: admin.applications || [],
    products: admin.products || [],
    partners: admin.partners || [],
    tasks: admin.tasks || [],
    customers: admin.customers || [],
    documents: admin.documents || [],
    notifications: admin.notifications || [],
    settings: admin.settings || {}
  });
}));

const READ_ONLY_ADMIN_COLLECTIONS = new Set(['partners']);

app.put('/api/admin/store/:name', requireSession, requireRole('staff', 'admin', 'super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  const name = String(req.params.name || '').toLowerCase();
  if (name === 'notifications') {
    res.status(409).json({ ok: false, error: 'Notification history is server-authoritative. Use the per-item notification endpoints.' });
    return;
  }
  if (READ_ONLY_ADMIN_COLLECTIONS.has(name)) {
    audit(req, { type: 'admin.store_write_blocked', summary: 'Blocked admin collection replacement: ' + name, targetType: 'admin_store', targetId: name, meta: { name, reason: 'read_only' } });
    return res.status(403).json({ ok: false, error: 'Lender/partner records are read-only and cannot be modified through the Admin Portal.' });
  }
  const value = validate.adminCollection(name, req.body);
  await store.setAdminCollection(name, value);
  if (name === 'leads' || name === 'notifications') markNotificationDataDirty('admin-store-' + name);
  const stats = await store.stats();
  const count = Array.isArray(value) ? value.length : Object.keys(value).length;
  audit(req, { type: 'admin.store_updated', summary: 'Admin data updated: ' + name, targetType: 'admin_store', targetId: name, meta: { name, count } });
  res.json({
    ok: true,
    name,
    count,
    updatedAt: stats.updatedAt
  });
}));

/* ------------------------------------- granular admin collection APIs */

const ADMIN_ITEM_COLLECTIONS = (validate.ADMIN_ARRAYS || []).slice();

function isAdminItemCollection(name) {
  return ADMIN_ITEM_COLLECTIONS.includes(name);
}

function makeItemId(prefix) {
  return String(prefix || 'ITM').toUpperCase() + '-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
}

async function readAdminCollection(name) {
  const admin = await store.adminData();
  const list = Array.isArray(admin[name]) ? admin[name].slice() : [];
  return list;
}

async function writeAdminCollection(req, name, list) {
  const safe = Array.isArray(list) ? list : [];
  await store.setAdminCollection(name, safe);
  const stats = await store.stats();
  audit(req, { type: 'admin.store_updated', summary: 'Admin data updated: ' + name, targetType: 'admin_store', targetId: name, meta: { name, count: safe.length } });
  return stats;
}

app.post('/api/track', asyncRoute(async (req, res) => {
  const ip = verifiedClientIp(req);
  if (await pwRateLimited('track:' + ip, 120, 60 * 1000)) {
    res.status(429).json({ error: 'Too many requests.' });
    return;
  }
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const type = validate.text(body.type, 40).toLowerCase();
  const allowed = ['page_view', 'form_start', 'form_step', 'form_submit', 'submit_attempt', 'form_submit_success', 'form_submit_failed', 'form_abandon', 'cta_click', 'enquiry_click', 'whatsapp_click', 'phone_click', 'email_click', 'download_click', 'external_link_click'];
  if (!allowed.includes(type)) {
    res.status(400).json({ error: 'Invalid event type.' });
    return;
  }
  const page = validate.text(body.page || '/', 200).slice(0, 200);
  const visitorId = validate.text(body.visitorId, 80).slice(0, 80);
  const eventId = validate.text(body.eventId, 120).slice(0, 120);
  const referrer = validate.text(body.referrer, 200).slice(0, 200);
  const safeMeta = {};
  if (body.meta && typeof body.meta === 'object' && !Array.isArray(body.meta)) {
    ['form', 'product', 'source', 'field', 'reason', 'action', 'label', 'href', 'utm_source', 'utm_medium', 'utm_campaign', 'step', 'seconds', 'fieldsTouched'].forEach((k) => {
      if (body.meta[k] != null) safeMeta[k] = validate.text(body.meta[k], 160);
    });
  }
  const ua = validate.text(req.get('user-agent') || '', 160);
  const uaLower = ua.toLowerCase();
  const deviceType = /mobile|android|iphone|ipod/.test(uaLower) ? 'mobile' : /ipad|tablet/.test(uaLower) ? 'tablet' : ua ? 'desktop' : 'unknown';
  await store.addAnalyticsEvent({
    eventId: eventId || undefined,
    type,
    page,
    visitorId: visitorId || null,
    sessionId: validate.text(body.sessionId, 80).slice(0, 80) || null,
    referrer,
    utmSource: validate.text(body.utmSource || safeMeta.utm_source, 80),
    utmMedium: validate.text(body.utmMedium || safeMeta.utm_medium, 80),
    utmCampaign: validate.text(body.utmCampaign || safeMeta.utm_campaign, 120),
    deviceType,
    ip: crypto.createHash('sha256').update(String(ip)).digest('hex').slice(0, 16),
    ua,
    meta: safeMeta
  });
  res.json({ ok: true });
}));

app.get('/api/admin/analytics', requireSession, requireRole('staff', 'admin', 'super_admin'), asyncRoute(async (req, res) => {
  const data = await store.getAnalytics();
  const events = Array.isArray(data.events) ? data.events : [];
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const since7 = now - 7 * dayMs;
  const since30 = now - 30 * dayMs;
  const inRange = (e, since) => { const t = new Date(e.at || 0).getTime(); return t >= since; };
  const events7 = events.filter((e) => inRange(e, since7));
  const events30 = events.filter((e) => inRange(e, since30));
  const count = (arr, type) => arr.filter((e) => e && e.type === type).length;
  const uniq = (arr, type) => {
    const s = new Set();
    arr.forEach((e) => { if (e && (!type || e.type === type)) s.add(e.visitorId || e.ip || 'unknown'); });
    return s.size;
  };
  const byDayMap = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * dayMs);
    const key = d.toISOString().slice(0, 10);
    byDayMap[key] = { date: key, pageViews: 0, formStarts: 0, formSubmits: 0 };
  }
  events7.forEach((e) => {
    const key = String(e.at || '').slice(0, 10);
    if (!byDayMap[key]) return;
    if (e.type === 'page_view') byDayMap[key].pageViews += 1;
    if (e.type === 'form_start') byDayMap[key].formStarts += 1;
    if (e.type === 'form_submit' || e.type === 'form_submit_success' || e.type === 'submit_attempt') byDayMap[key].formSubmits += 1;
  });
  const pageMap = {};
  const sourceMap = {};
  const deviceMap = {};
  const utmMap = {};
  const landingMap = {};
  const refMap = {};
  events30.forEach((e) => {
    if (!e) return;
    if (e.type === 'page_view') {
      const page = String(e.page || '/').slice(0, 120);
      pageMap[page] = (pageMap[page] || 0) + 1;
      const device = String(e.deviceType || e.device_type || 'unknown').toLowerCase() || 'unknown';
      deviceMap[device] = (deviceMap[device] || 0) + 1;
      const utm = String(e.utmSource || e.utm_source || (e.meta && e.meta.utm_source) || '').trim().toLowerCase();
      const ref = String(e.referrer || '').trim();
      let source = 'direct';
      if (utm) source = utm;
      else if (ref) {
        try { const host = new URL(ref).hostname.replace(/^www\./, ''); source = host || 'referral'; }
        catch (_) { source = 'referral'; }
      }
      sourceMap[source] = (sourceMap[source] || 0) + 1;
      if (ref) { try { const host = new URL(ref).hostname.replace(/^www\./, ''); if (host) refMap[host] = (refMap[host] || 0) + 1; } catch (_) {} }
      const campaign = String(e.utmCampaign || e.utm_campaign || (e.meta && e.meta.utm_campaign) || '').trim();
      if (campaign) utmMap[campaign] = (utmMap[campaign] || 0) + 1;
      if (!landingMap[e.visitorId || e.ip || page + e.at]) landingMap[e.visitorId || e.ip || page + e.at] = page;
    }
  });
  const landingPages = {};
  Object.values(landingMap).forEach(p => { landingPages[p] = (landingPages[p] || 0) + 1; });
  const topList = (obj, keyName) => Object.entries(obj).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v]) => ({ [keyName]: k, count: v }));
  const topPages = topList(pageMap, 'page').map(x => ({ page: x.page, views: x.count }));
  const trafficSources = topList(sourceMap, 'source');
  const devices = topList(deviceMap, 'device');
  const utmCampaigns = topList(utmMap, 'campaign');
  const topReferrers = topList(refMap, 'referrer');
  const topLandingPages = topList(landingPages, 'page').map(x => ({ page: x.page, entries: x.count }));
  const recent = events.slice(-20).reverse().map((e) => ({
    at: e.at, type: e.type, page: e.page || '', visitorId: e.visitorId || '', deviceType: e.deviceType || '', referrer: e.referrer || '', meta: e.meta || {}
  }));
  const lastFormAttempt = [...events].reverse().find((e) => e && ['form_start', 'form_submit', 'form_submit_success', 'form_submit_failed'].includes(e.type));
  res.json({
    ok: true,
    summary: {
      totalPageViews: count(events, 'page_view'),
      uniqueVisitors: uniq(events.filter((e) => e.type === 'page_view')),
      formStarts: count(events, 'form_start'),
      formSubmits: count(events, 'form_submit') + count(events, 'form_submit_success') + count(events, 'submit_attempt'),
      formSubmitSuccess: count(events, 'form_submit_success'),
      formAbandon: count(events, 'form_abandon'),
      ctaClicks: count(events, 'cta_click') + count(events, 'enquiry_click'),
      whatsappClicks: count(events, 'whatsapp_click'),
      phoneClicks: count(events, 'phone_click'),
      emailClicks: count(events, 'email_click'),
      last7PageViews: count(events7, 'page_view'),
      last7UniqueVisitors: uniq(events7.filter((e) => e.type === 'page_view')),
      last7FormStarts: count(events7, 'form_start'),
      last7FormSubmits: count(events7, 'form_submit') + count(events7, 'form_submit_success') + count(events7, 'submit_attempt'),
      last7FormAbandon: count(events7, 'form_abandon'),
      last7CtaClicks: count(events7, 'cta_click') + count(events7, 'enquiry_click'),
      last7PhoneClicks: count(events7, 'phone_click'),
      last7WhatsappClicks: count(events7, 'whatsapp_click'),
      lastFormAttemptAt: lastFormAttempt ? lastFormAttempt.at : null,
      lastFormAttemptType: lastFormAttempt ? lastFormAttempt.type : null
    },
    daily: Object.values(byDayMap),
    topPages,
    trafficSources,
    devices,
    utmCampaigns,
    topReferrers,
    topLandingPages,
    recent
  });
}));

app.get('/api/admin/import-article', requireSession, requireRole('staff', 'admin', 'super_admin'), asyncRoute(async (req, res) => {
  const rawUrl = validate.text(req.query.url, 1000);
  let safe;
  try {
    safe = await assertSafeUrl(rawUrl);
  } catch (e) {
    res.status(e && e.status ? e.status : 400).json({ error: (e && e.message) || 'Invalid URL.' });
    return;
  }
  let html = '';
  try {
    html = await safeFetchText(safe.url.toString(), {
      timeoutMs: 10000,
      maxBytes: 300000,
      maxRedirects: 3,
      headers: { 'Accept': 'text/html,application/xhtml+xml', 'User-Agent': 'ASFinancialAdmin/1.0' }
    });
  } catch (e) {
    const status = e && e.status ? e.status : 502;
    res.status(status).json({ error: (e && e.message) || 'Could not fetch URL.' });
    return;
  }
  const pick = (re) => { const m = html.match(re); return m ? String(m[1] || '').replace(/\s+/g, ' ').trim() : ''; };
  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i)
    || pick(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
    || pick(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  const desc = pick(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)
    || pick(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i)
    || pick(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)
    || pick(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i);
  res.json({ ok: true, article: { title: title.slice(0, 180), excerpt: desc.slice(0, 300), url: safe.url.toString() } });
}));

let _reminderLock = Promise.resolve();
async function ensureLeadReminderNotifications(opts = {}) {
  const tableMode = !!opts.table;
  const run = async () => {
  if (!store.adminData || !store.setAdminCollection) return;
  const admin = await store.adminData();
  const leads = Array.isArray(admin.leads) ? admin.leads : [];
  let notifications = Array.isArray(admin.notifications) ? admin.notifications.slice() : [];
  // Dedupe by id defensively (concurrent/race safety)
  const seen = new Set();
  notifications = notifications.filter(n => { const id = String(n && n.id || ''); if (!id || seen.has(id)) return false; seen.add(id); return true; });
  const existing = new Map(notifications.map(n => [String(n && n.id || ''), n]));
  const now = Date.now();
  const today = kolkataDateISO(new Date());
  const next7 = addDaysISO(today, 7);
  let changed = false;

  const upsert = (n) => {
    const id = String(n.id || '');
    if (!id) return;
    const prev = existing.get(id);
    if (prev) {
      if (prev.dismissed || prev.acknowledged) return; // keep dismissed/acknowledged until new event creates new id
      return;
    }
    notifications.unshift(n);
    existing.set(id, n);
    changed = true;
  };

  // Existing SLA reminders from admin leads
  const activeSlaKeys = [];
  for (const lead of leads) {
    if (!lead || !lead.id) continue;
    const status = String(lead.status || 'New');
    if (!['New', 'Contacted'].includes(status)) continue;
    const created = new Date(lead.createdAt || lead.receivedAt || 0).getTime();
    if (!created) continue;
    const ageHrs = (now - created) / 36e5;
    const followUpDue = lead.followUpDate ? (new Date(String(lead.followUpDate).slice(0,10) + 'T23:59:59').getTime() < now) : false;
    const rules = [];
    if (status === 'New' && ageHrs >= 24) rules.push({ rule:'new-24h', title:'SLA reminder: New lead not contacted', message:[lead.name,lead.phone,lead.product].filter(Boolean).join(' • ').slice(0,220)+' has been waiting over 24 hours.' });
    if (status === 'Contacted' && ageHrs >= 72) rules.push({ rule:'contacted-72h', title:'SLA reminder: Follow-up needed', message:[lead.name,lead.phone,lead.product].filter(Boolean).join(' • ').slice(0,220)+' needs follow-up (72+ hours).' });
    if (followUpDue) rules.push({ rule:'followup-due', title:'Follow-up due', message:[lead.name,lead.phone,lead.product].filter(Boolean).join(' • ').slice(0,220)+' has a past-due follow-up date ('+String(lead.followUpDate).slice(0,10)+').' });
    for (const r of rules) {
      const leadId = String(lead.id);
      const item = { id: 'NTF-SLA-' + r.rule + '-' + leadId, type:'lead.sla', title:r.title, message:r.message, targetType:'lead', targetId:leadId, read:false, createdAt:new Date().toISOString(), meta:{ rule:r.rule, leadStatus:status } };
      const dedupeKey = 'sla:' + r.rule + ':' + leadId;
      if (tableMode && typeof store.insertNotificationIdempotent === 'function') {
        activeSlaKeys.push(dedupeKey);
        try {
          const inserted = await store.insertNotificationIdempotent(Object.assign({}, item, { dedupeKey }));
          if (inserted) {
            Promise.resolve(notifyEmail.sendMail({
              to: String(process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL || 'tharunilodi@gmail.com').trim().toLowerCase(),
              subject: '[AS Financial] ' + r.title,
              text: r.title + '\n\n' + r.message + '\n\nAdmin: https://as-1ysm.onrender.com/admin.html',
              html: '<div style="font-family:Arial,sans-serif;color:#24324a"><h2 style="margin:0 0 10px">' + String(r.title).replace(/[&<>"]/g, (c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])) + '</h2><p style="white-space:pre-wrap">' + String(r.message).replace(/[&<>"]/g, (c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])) + '</p><p><a href="https://as-1ysm.onrender.com/admin.html">Open admin dashboard</a></p></div>'
            })).catch((e) => console.warn('[email] sla reminder failed:', e && e.message ? e.message : e));
          }
        } catch (e) {
          console.warn('[sla] table insert failed:', e && e.message ? e.message : e);
        }
      } else {
        upsert(item);
      }
    }
  }
  if (tableMode && typeof store.supersedeSlaReminders === 'function') {
    try { await store.supersedeSlaReminders(activeSlaKeys); } catch (e) {
      console.warn('[sla] table supersede failed:', e && e.message ? e.message : e);
    }
  }

  if (!tableMode) {
  // Follow-up reminders from actual enquiry records
  try {
    if (store.listEnquiries) {
      const enquiries = await store.listEnquiries();
      for (const e of (Array.isArray(enquiries) ? enquiries : [])) {
        if (!e || !e.id) continue;
        if (e.followUpCompletedAt) continue;
        const date = String(e.followUpDate || '').slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
        let bucket = '';
        if (date < today) bucket = 'overdue';
        else if (date === today) bucket = 'today';
        else if (date > today && date <= next7) bucket = 'upcoming';
        else continue;
        const label = bucket === 'overdue' ? 'Overdue follow-up' : (bucket === 'today' ? "Today's follow-up" : 'Upcoming follow-up');
        const id = 'NTF-FU-' + bucket + '-' + String(e.id) + '-' + date;
        upsert({
          id,
          type: 'followup.reminder',
          title: label,
          message: [e.name, e.phone, e.product].filter(Boolean).join(' • ').slice(0, 220) + ' — follow-up ' + date + '.',
          targetType: 'enquiry',
          targetId: String(e.id),
          read: false,
          acknowledged: false,
          dismissed: false,
          createdAt: new Date().toISOString(),
          meta: { bucket, followUpDate: date, enquiryStatus: e.status || '', reminderKey: bucket + ':' + String(e.id) + ':' + date }
        });
      }
    }
  } catch (e) { console.warn('[followup-reminder] generation failed:', e && e.message ? e.message : e); }

  // Clean up stale pending follow-up reminders when follow-up is completed/rescheduled/out of window
  try {
    const enquiries = store.listEnquiries ? await store.listEnquiries() : [];
    const byId = new Map((Array.isArray(enquiries) ? enquiries : []).map(e => [String(e.id), e]));
    let removed = false;
    notifications = notifications.filter(n => {
      if (!n || String(n.type) !== 'followup.reminder') return true;
      if (n.dismissed || n.acknowledged) return true; // keep history state
      const e = byId.get(String(n.targetId || ''));
      if (!e) return false;
      if (e.followUpCompletedAt) { removed = true; return false; }
      const date = String(e.followUpDate || '').slice(0, 10);
      const metaDate = String((n.meta && n.meta.followUpDate) || '').slice(0, 10);
      if (metaDate && date !== metaDate) { removed = true; return false; }
      let bucket = '';
      if (date < today) bucket = 'overdue';
      else if (date === today) bucket = 'today';
      else if (date > today && date <= next7) bucket = 'upcoming';
      if (!bucket) { removed = true; return false; }
      const expectedId = 'NTF-FU-' + bucket + '-' + String(e.id) + '-' + date;
      if (String(n.id) !== expectedId) { removed = true; return false; }
      return true;
    });
    if (removed) changed = true;
  } catch (e) { /* best effort */ }
  }

  if (changed) {
    // Final dedupe before write
    const outSeen = new Set();
    notifications = notifications.filter(n => { const id = String(n && n.id || ''); if (!id || outSeen.has(id)) return false; outSeen.add(id); return true; });
    notifications = trimNotificationHistory(notifications);
    await store.setAdminCollection('notifications', notifications);
  }
  };
  _reminderLock = _reminderLock.then(run, run);
  return _reminderLock;
}

app.get('/api/admin/:collection', requireSession, requireRole('staff', 'admin', 'super_admin'), asyncRoute(async (req, res, next) => {
  const collection = String(req.params.collection || '').toLowerCase();
  if (collection === 'store' || collection === 'export') return next();
  if (!isAdminItemCollection(collection)) return next();
  let notificationCountsOut = null;
  let notificationStateCountsOut = null;
  if (collection === 'notifications') {
    const force = String(req.query.refresh || '') === '1';
    try {
      const tableReady = store.notificationsTableReady ? await store.notificationsTableReady() : false;
      const sync = await refreshNotificationData(tableReady, force);
      res.setHeader('X-Notification-Sync', sync.ran ? sync.reason : 'skipped');
      if (sync.tableReady && store.syncFollowupReminders && store.listNotifications) {
        const paging = notificationPaging(req.query);
        const stateFilter = validate.text(req.query.state, 20).toLowerCase();
        const unreadFilter = stateFilter === 'unread';
        const pendingFilter = stateFilter === 'pending';
        const page = await store.listNotifications({
          limit: paging.limit,
          offset: paging.offset,
          state: (unreadFilter || pendingFilter) ? '' : stateFilter,
          type: validate.text(req.query.type, 60).toLowerCase(),
          q: validate.text(req.query.q, 120),
          pending: String(req.query.pending || '') === '1' || unreadFilter || pendingFilter,
          reminders: pendingFilter,
          unread: unreadFilter
        });
        if (page) {
          res.json({ ok: true, collection, items: page.items, count: page.items.length, total: page.total, limit: page.limit, offset: page.offset, counts: page.counts, stateCounts: page.stateCounts });
          return;
        }
      }
    } catch (e) { console.warn('[notifications] table path unavailable, using JSON store:', e && e.message ? e.message : e); }
  }
  let items = await readAdminCollection(collection);
  if (collection === 'notifications') {
    notificationCountsOut = notificationCounts(items);
    notificationStateCountsOut = notificationStateCounts(items);
  }

  const q = validate.text(req.query.q, 120).toLowerCase();
  const status = validate.text(req.query.status, 60).toLowerCase();
  const owner = validate.text(req.query.owner || req.query.assignedTo, 120).toLowerCase();
  const type = validate.text(req.query.type, 60).toLowerCase();

  if (status) {
    items = items.filter((it) => String((it && (it.status || it.stage)) || '').toLowerCase() === status);
  }
  if (owner) {
    items = items.filter((it) => {
      const o = String((it && (it.owner || it.assignedTo || it.assignee)) || '').toLowerCase();
      return o === owner;
    });
  }
  if (type) {
    items = items.filter((it) => String((it && (it.type || it.docType || it.category)) || '').toLowerCase() === type);
  }
  if (collection === 'notifications') {
    const state = validate.text(req.query.state, 20).toLowerCase();
    if (state === 'unread') {
      items = items.filter((it) => it && !it.dismissed && !it.acknowledged && !it.read &&
        !['completed', 'superseded'].includes(notificationStateOf(it)));
    } else if (state) {
      items = items.filter((it) => notificationStateOf(it) === state);
    }
    if (String(req.query.pending || '') === '1') items = items.filter((it) => notificationStateOf(it) === 'pending');
  }
  if (q) {
    items = items.filter((it) => {
      try {
        const hay = JSON.stringify(it || {}).toLowerCase();
        return hay.includes(q);
      } catch (e) {
        return false;
      }
    });
  }

  const total = items.length;
  const hasLimit = req.query.limit !== undefined || req.query.offset !== undefined || req.query.page !== undefined;
  let limit = Number(req.query.limit);
  if (!Number.isFinite(limit) || limit <= 0) limit = hasLimit ? 50 : total || 0;
  limit = Math.max(1, Math.min(limit, 500));
  let offset = Number(req.query.offset);
  if (!Number.isFinite(offset) || offset < 0) {
    const page = Number(req.query.page);
    offset = Number.isFinite(page) && page > 0 ? Math.floor((page - 1) * limit) : 0;
  }
  offset = Math.max(0, Math.floor(offset));

  const paged = hasLimit ? items.slice(offset, offset + limit) : items;
  const payload = {
    ok: true,
    collection,
    items: paged,
    count: paged.length,
    total,
    limit: hasLimit ? limit : total,
    offset: hasLimit ? offset : 0
  };
  if (collection === 'notifications') {
    payload.counts = notificationCountsOut || notificationCounts(items);
    payload.stateCounts = notificationStateCountsOut || notificationStateCounts(items);
  }
  res.json(payload);
}));

function applyCollectionRules(collection, item, existing, session) {
  const out = Object.assign({}, item || {});
  const actorEmail = session && session.email ? String(session.email) : '';
  const actorId = session && session.userId ? String(session.userId) : '';
  const actorName = actorEmail.split('@')[0] || '';

  // ownership/assignment defaults
  if (['leads', 'customers', 'tasks', 'documents'].includes(collection)) {
    if (!existing) {
      if (!out.owner && !out.assignedTo && !out.assignee) out.owner = actorName || actorEmail || 'Admin';
      if (!out.createdBy) out.createdBy = actorEmail || actorId || '';
    }
    if (out.owner && !out.assignedTo) out.assignedTo = out.owner;
    if (out.assignedTo && !out.owner) out.owner = out.assignedTo;
  }

  // basic workflow normalization
  if (collection === 'tasks' && typeof out.done !== 'boolean') out.done = Boolean(out.done);
  if (collection === 'notifications') {
    if (typeof out.read !== 'boolean') out.read = Boolean(out.read);
    // Acknowledgement/dismissal history is additive and cannot be cleared by a
    // generic collection update. State may move forward, never backward.
    if (existing && (existing.acknowledged || existing.acknowledgedAt)) {
      out.acknowledged = true;
      out.acknowledgedAt = existing.acknowledgedAt || new Date().toISOString();
    }
    if (existing && (existing.dismissed || existing.dismissedAt)) {
      out.dismissed = true;
      out.dismissedAt = existing.dismissedAt || new Date().toISOString();
    }
    if (typeof out.acknowledged !== 'boolean') out.acknowledged = false;
    if (typeof out.dismissed !== 'boolean') out.dismissed = false;
    if (out.acknowledged || out.dismissed) out.read = true;
    if (out.acknowledged && !out.acknowledgedAt) out.acknowledgedAt = new Date().toISOString();
    if (out.dismissed && !out.dismissedAt) out.dismissedAt = new Date().toISOString();
  }
  if (collection === 'documents' && !out.status) out.status = existing && existing.status ? existing.status : 'Pending';
  if (collection === 'leads' && !out.status) out.status = existing && existing.status ? existing.status : 'New';

  // simple status value guardrails (non-breaking: only normalize known aliases)
  if (collection === 'documents') {
    const map = { pending: 'Pending', requested: 'Requested', received: 'Received', verified: 'Verified', rejected: 'Rejected' };
    const k = String(out.status || '').toLowerCase();
    if (map[k]) out.status = map[k];
  }
  if (collection === 'tasks') {
    const st = String(out.status || '').toLowerCase();
    if (!out.status) out.status = out.done ? 'Done' : 'Open';
    if (st === 'done' || st === 'completed') { out.done = true; out.status = 'Done'; }
    if (st === 'open' || st === 'todo' || st === 'pending') { out.done = false; out.status = 'Open'; }
  }

  // prevent privilege/identity spoofing fields from client
  delete out.__proto__;
  return out;
}

/* ------------------------- notification pagination / ownership (H2, H4) */
// Keep the JSON store's state model identical to the admin UI: "pending" is a
// follow-up reminder that still needs action, while unread enquiry alerts are
// "unread". The Postgres path mirrors this in store-pg.js.
function notificationStateOf(n) {
  const state = String((n && (n.state || (n.legacy && n.legacy.state))) || '').toLowerCase();
  if (n && n.dismissed) return 'dismissed';
  if (n && n.acknowledged) return 'acknowledged';
  if (state === 'dismissed' || state === 'acknowledged' || state === 'completed' || state === 'superseded') return state;
  if (String((n && n.type) || '') === 'followup.reminder') return 'pending';
  return n && n.read ? 'read' : 'unread';
}

function notificationIsUnread(n) {
  if (!n || n.dismissed || n.acknowledged || n.read) return false;
  const state = notificationStateOf(n);
  return state !== 'completed' && state !== 'superseded';
}

function notificationStateCounts(items) {
  const counts = { all: 0, pending: 0, unread: 0, acknowledged: 0, dismissed: 0, completed: 0, superseded: 0 };
  (Array.isArray(items) ? items : []).forEach((n) => {
    if (!n) return;
    const state = notificationStateOf(n);
    counts.all++;
    if (notificationIsUnread(n)) counts.unread++;
    if (state !== 'unread' && state !== 'read' && counts[state] !== undefined) counts[state]++;
  });
  return counts;
}

function notificationCounts(items) {
  const counts = { overdue: 0, today: 0, upcoming: 0, completed: 0, pending: 0 };
  (Array.isArray(items) ? items : []).forEach((n) => {
    if (!n || String(n.type) !== 'followup.reminder') return;
    if (notificationStateOf(n) === 'completed') counts.completed++;
    if (notificationStateOf(n) !== 'pending') return;
    counts.pending++;
    const bucket = String((n.meta && n.meta.bucket) || '');
    if (counts[bucket] !== undefined) counts[bucket]++;
  });
  return counts;
}

function notificationPaging(query) {
  const limitRaw = Number(query && query.limit);
  let limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.floor(limitRaw) : 50;
  limit = Math.max(1, Math.min(limit, 500));
  const offsetRaw = Number(query && query.offset);
  let offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? Math.floor(offsetRaw) : 0;
  offset = Math.max(0, offset);
  return { limit, offset };
}

function identityKeys(value) {
  if (value === null || value === undefined) return [];
  const raw = String(value).trim().toLowerCase();
  if (!raw) return [];
  const keys = [raw];
  const local = raw.split('@')[0];
  if (local && local !== raw) keys.push(local);
  return keys;
}

function sessionIdentityKeys(session) {
  if (!session) return [];
  const keys = new Set();
  [session.email, session.userId, session.name].forEach((v) => identityKeys(v).forEach(k => keys.add(k)));
  return Array.from(keys);
}

function ownerValues(record) {
  if (!record || typeof record !== 'object') return [];
  const meta = record.meta && typeof record.meta === 'object' ? record.meta : {};
  const values = [record.owner, record.assignedTo, record.assignee, meta.owner, meta.assignedTo, meta.assignee];
  const out = [];
  values.forEach((v) => {
    if (v === null || v === undefined) return;
    String(v).split(/[;,|]/).forEach((part) => {
      const t = part.trim();
      if (t) out.push(t);
    });
  });
  return out;
}

function ownersMatch(session, owners) {
  const actor = new Set(sessionIdentityKeys(session));
  if (!actor.size) return false;
  return ownerValues({ owner: owners }).some((owner) => identityKeys(owner).some(k => actor.has(k)));
}

const NOTIFICATION_TARGET_COLLECTIONS = {
  lead: 'leads', customer: 'customers', task: 'tasks', document: 'documents', application: 'applications'
};

async function resolveNotificationOwnership(n) {
  const direct = ownerValues(n);
  if (direct.length) return { owner: direct.join(', '), source: 'notification', targetFound: true };

  const targetType = String((n && n.targetType) || '').toLowerCase();
  const targetId = String((n && n.targetId) || '');
  if (!targetId) return { owner: '', source: '', targetFound: false };

  let target = null;
  if (targetType === 'enquiry' && typeof store.findEnquiry === 'function') {
    target = await store.findEnquiry(targetId);
  } else {
    const collection = NOTIFICATION_TARGET_COLLECTIONS[targetType];
    if (collection) {
      const items = await readAdminCollection(collection);
      target = items.find(x => x && String(x.id) === targetId) || null;
    }
  }
  if (!target) return { owner: '', source: '', targetFound: false };
  const owners = ownerValues(target);
  return { owner: owners.join(', '), source: targetType || 'target', targetFound: true };
}

async function authorizeNotificationAction(req, n, action) {
  const role = req.session.role || 'advisor';
  if (roleAtLeast(role, 'admin')) return { allowed: true, owner: '', reason: 'admin' };
  const info = await resolveNotificationOwnership(n);
  if (!info.targetFound) {
    audit(req, { type: 'notification.permission_denied', summary: 'Notification ' + action + ' denied: target unavailable', targetType: 'notification', targetId: n && n.id, meta: { action, reason: 'target-unavailable' } });
    return { allowed: false, owner: info.owner, reason: 'target-unavailable' };
  }
  if (info.owner && !ownersMatch(req.session, info.owner)) {
    audit(req, { type: 'notification.permission_denied', summary: 'Notification ' + action + ' denied: not owner', targetType: 'notification', targetId: n && n.id, meta: { action, reason: 'not-owner', owner: info.owner } });
    return { allowed: false, owner: info.owner, reason: 'not-owner' };
  }
  return { allowed: true, owner: info.owner, reason: info.owner ? 'owner' : 'unassigned' };
}

function notificationActorMeta(req) {
  const session = req && req.session ? req.session : {};
  return {
    email: String(session.email || ''),
    userId: String(session.userId || ''),
    role: String(session.role || '')
  };
}

const LENDER_LOGO_DIR = path.join(ROOT, 'assets', 'img', 'lenders');
function resolveLenderLogo(name) {
  const needle = String(name || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]+/g, ' ').trim();
  if (!needle || !/^[a-z0-9 ]{2,80}$/.test(needle)) return '';
  let files = [];
  try { files = fsSync.readdirSync(LENDER_LOGO_DIR); } catch (_) { return ''; }
  let best = '';
  for (const file of files) {
    if (!/\.(svg|png|jpe?g|webp)$/i.test(file)) continue;
    const key = file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    if (needle === key) return 'assets/img/lenders/' + file;
    if ((needle.includes(key) || key.includes(needle)) && !best) best = 'assets/img/lenders/' + file;
  }
  return best;
}

app.post('/api/admin/resolve-logo', requireSession, requireRole('staff', 'admin', 'super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  res.json({ ok: true, logo: resolveLenderLogo(req.body && req.body.name) });
}));

app.post('/api/admin/:collection', requireSession, requireRole('staff', 'admin', 'super_admin'), requireCsrf, asyncRoute(async (req, res, next) => {
  const collection = String(req.params.collection || '').toLowerCase();
  if (!isAdminItemCollection(collection)) return next();
  if (READ_ONLY_ADMIN_COLLECTIONS.has(collection)) {
    audit(req, { type: 'admin.collection_write_blocked', summary: 'Blocked admin collection create: ' + collection, targetType: 'admin_collection', targetId: collection, meta: { collection, action: 'create', reason: 'read_only' } });
    return res.status(403).json({ ok: false, error: 'Lender/partner records are read-only and cannot be modified through the Admin Portal.' });
  }
  let items = await readAdminCollection(collection);
  const body = validate.adminItem ? validate.adminItem(req.body || {}) : (req.body || {});
  const now = new Date().toISOString();
  const prefixes = { leads: 'LEAD', products: 'PRD', partners: 'PRT', tasks: 'TSK', customers: 'CUS', documents: 'DOC', notifications: 'NTF' };
  let item = Object.assign({}, body);
  const suppliedId = String(item.id || '').trim();
  if (!suppliedId) {
    item.id = makeItemId(prefixes[collection] || 'ITM');
    if (items.some((x) => x && String(x.id) === String(item.id))) {
      item.id = makeItemId(prefixes[collection] || 'ITM');
    }
  } else {
    item.id = suppliedId;
    if (items.some((x) => x && String(x.id) === String(item.id))) {
      res.status(409).json({ error: 'Duplicate ID. This record already exists.' });
      return;
    }
  }
  if (!item.createdAt) item.createdAt = now;
  item.updatedAt = now;
  item = applyCollectionRules(collection, item, null, req.session);
  if (collection === 'leads') markNotificationDataDirty('lead-created');
  if (collection === 'notifications' && store.notificationsTableReady && typeof store.insertNotificationIdempotent === 'function' && await store.notificationsTableReady()) {
    const created = await store.insertNotificationIdempotent(Object.assign({}, item, { dedupeKey: 'admin:' + item.id }));
    const stored = created || (typeof store.getNotification === 'function' ? await store.getNotification(item.id) : null);
    if (stored) {
      audit(req, { type: 'notification.created', summary: 'Notification ' + stored.id + ' created', targetType: 'notification', targetId: stored.id, meta: { type: stored.type } });
      res.status(201).json({ ok: true, collection, item: stored, count: 1, updatedAt: stored.updatedAt });
      return;
    }
  }
  items.unshift(item);
  if (collection === 'notifications') items = trimNotificationHistory(items);
  const stats = await writeAdminCollection(req, collection, items);
  res.status(201).json({ ok: true, collection, item, count: items.length, updatedAt: stats.updatedAt });
}));

app.get('/api/admin/:collection/:id', requireSession, requireRole('staff', 'admin', 'super_admin'), asyncRoute(async (req, res, next) => {
  const collection = String(req.params.collection || '').toLowerCase();
  if (collection === 'store') return next();
  if (!isAdminItemCollection(collection)) return next();
  const id = String(req.params.id || '');
  if (collection === 'notifications' && store.notificationsTableReady && typeof store.getNotification === 'function' && await store.notificationsTableReady()) {
    const found = await store.getNotification(id);
    if (found) { res.json({ ok: true, collection, item: found }); return; }
  }
  const items = await readAdminCollection(collection);
  const item = items.find((x) => x && String(x.id) === id);
  if (!item) { res.status(404).json({ error: 'Item not found.' }); return; }
  res.json({ ok: true, collection, item });
}));

app.patch('/api/admin/:collection/:id', requireSession, requireRole('staff', 'admin', 'super_admin'), requireCsrf, asyncRoute(async (req, res, next) => {
  const collection = String(req.params.collection || '').toLowerCase();
  if (!isAdminItemCollection(collection)) return next();
  if (READ_ONLY_ADMIN_COLLECTIONS.has(collection)) {
    audit(req, { type: 'admin.collection_write_blocked', summary: 'Blocked admin collection update: ' + collection, targetType: 'admin_collection', targetId: String(req.params.id || ''), meta: { collection, action: 'update', reason: 'read_only' } });
    return res.status(403).json({ ok: false, error: 'Lender/partner records are read-only and cannot be modified through the Admin Portal.' });
  }
  const id = String(req.params.id || '');
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const allowedStates = ['pending', 'acknowledged', 'dismissed', 'completed', 'superseded'];
  const requestedState = String(body.state || '').toLowerCase();
  const state = allowedStates.includes(requestedState) ? requestedState : undefined;
  const acknowledged = !!body.acknowledged || state === 'acknowledged';
  const dismissed = !!body.dismissed || state === 'dismissed';
  const action = acknowledged ? 'notification.acknowledged' : dismissed ? 'notification.dismissed' : 'notification.updated';

  if (collection === 'notifications' && store.notificationsTableReady && typeof store.updateNotificationState === 'function' && await store.notificationsTableReady()) {
    const existing = typeof store.getNotification === 'function' ? await store.getNotification(id) : null;
    if (existing) {
      if (state === 'superseded' && !roleAtLeast(req.session.role || 'advisor', 'admin')) {
        audit(req, { type: 'notification.permission_denied', summary: 'Notification state change denied', targetType: 'notification', targetId: id, meta: { action, reason: 'admin-only-state' } });
        res.status(403).json({ error: 'You do not have permission to change this notification state.' });
        return;
      }
      if (acknowledged || dismissed) {
        const authz = await authorizeNotificationAction(req, existing, action);
        if (!authz.allowed) {
          res.status(403).json({ error: 'You do not have permission to update this notification.' });
          return;
        }
      }
      const updated = await store.updateNotificationState(id, {
        state,
        read: typeof body.read === 'boolean' ? body.read : undefined,
        acknowledged,
        dismissed,
        actor: notificationActorMeta(req)
      });
      if (updated) {
        audit(req, { type: action, summary: 'Notification ' + id + ' updated', targetType: 'notification', targetId: id, meta: { state: updated.state, actor: notificationActorMeta(req) } });
        res.json({ ok: true, collection, item: updated, updatedAt: updated.updatedAt });
        return;
      }
    }
  }
  const items = await readAdminCollection(collection);
  const idx = items.findIndex((x) => x && String(x.id) === id);
  if (idx === -1) { res.status(404).json({ error: 'Item not found.' }); return; }
  const patch = validate.adminItem ? validate.adminItem(req.body || {}) : (req.body || {});
  if (collection === 'notifications') {
    if (state === 'superseded' && !roleAtLeast(req.session.role || 'advisor', 'admin')) {
      audit(req, { type: 'notification.permission_denied', summary: 'Notification state change denied', targetType: 'notification', targetId: id, meta: { action, reason: 'admin-only-state' } });
      res.status(403).json({ error: 'You do not have permission to change this notification state.' });
      return;
    }
    if (acknowledged || dismissed) {
      const authz = await authorizeNotificationAction(req, items[idx], action);
      if (!authz.allowed) {
        res.status(403).json({ error: 'You do not have permission to update this notification.' });
        return;
      }
    }
    const mergedMeta = Object.assign({}, items[idx].meta && typeof items[idx].meta === 'object' ? items[idx].meta : {}, patch.meta && typeof patch.meta === 'object' ? patch.meta : {});
    if (acknowledged) mergedMeta.acknowledgedBy = notificationActorMeta(req);
    if (dismissed) mergedMeta.dismissedBy = notificationActorMeta(req);
    patch.meta = mergedMeta;
  }
  const now = new Date().toISOString();
  let nextItem = Object.assign({}, items[idx], patch, { id: items[idx].id || id, updatedAt: now });
  if (!nextItem.createdAt && items[idx].createdAt) nextItem.createdAt = items[idx].createdAt;
  nextItem = applyCollectionRules(collection, nextItem, items[idx], req.session);
  nextItem.id = items[idx].id || id; // immutable
  if (!nextItem.createdAt && items[idx].createdAt) nextItem.createdAt = items[idx].createdAt;
  items[idx] = nextItem;
  if (collection === 'leads') markNotificationDataDirty('lead-updated');
  const stats = await writeAdminCollection(req, collection, items);
  if (collection === 'notifications') {
    audit(req, { type: action, summary: 'Notification ' + id + ' updated', targetType: 'notification', targetId: id, meta: { state: notificationStateOf(nextItem), actor: notificationActorMeta(req) } });
  }
  res.json({ ok: true, collection, item: nextItem, updatedAt: stats.updatedAt });
}));

app.delete('/api/admin/:collection/:id', requireSession, requireRole('staff', 'admin', 'super_admin'), requireCsrf, asyncRoute(async (req, res, next) => {
  const collection = String(req.params.collection || '').toLowerCase();
  if (!isAdminItemCollection(collection)) return next();
  if (READ_ONLY_ADMIN_COLLECTIONS.has(collection)) {
    audit(req, { type: 'admin.collection_write_blocked', summary: 'Blocked admin collection delete: ' + collection, targetType: 'admin_collection', targetId: String(req.params.id || ''), meta: { collection, action: 'delete', reason: 'read_only' } });
    return res.status(403).json({ ok: false, error: 'Lender/partner records are read-only and cannot be modified through the Admin Portal.' });
  }
  const id = String(req.params.id || '');
  if (collection === 'notifications' && store.notificationsTableReady && typeof store.deleteNotificationState === 'function' && await store.notificationsTableReady()) {
    const existing = typeof store.getNotification === 'function' ? await store.getNotification(id) : null;
    if (existing) {
      const action = String(existing.type) === 'followup.reminder' ? 'notification.dismissed' : 'notification.deleted';
      const authz = await authorizeNotificationAction(req, existing, action);
      if (!authz.allowed) {
        res.status(403).json({ error: 'You do not have permission to update this notification.' });
        return;
      }
    }
    const result = await store.deleteNotificationState(id, notificationActorMeta(req));
    if (result === undefined) { res.status(404).json({ error: 'Item not found.' }); return; }
    if (result) {
      audit(req, { type: result.dismissed ? 'notification.dismissed' : 'notification.deleted', summary: 'Notification ' + id + (result.dismissed ? ' dismissed' : ' deleted'), targetType: 'notification', targetId: id, meta: { actor: notificationActorMeta(req) } });
      res.json({ ok: true, collection, id, item: result.item, updatedAt: new Date().toISOString(), dismissed: !!result.dismissed });
      return;
    }
  }
  const items = await readAdminCollection(collection);
  const idx = items.findIndex((x) => x && String(x.id) === id);
  if (idx === -1) { res.status(404).json({ error: 'Item not found.' }); return; }
  if (collection === 'notifications') {
    const action = String(items[idx].type) === 'followup.reminder' ? 'notification.dismissed' : 'notification.deleted';
    const authz = await authorizeNotificationAction(req, items[idx], action);
    if (!authz.allowed) {
      res.status(403).json({ error: 'You do not have permission to update this notification.' });
      return;
    }
    const actor = notificationActorMeta(req);
    // Follow-up reminders should be dismissed, not hard-deleted, to prevent immediate regeneration.
    if (String(items[idx].type) === 'followup.reminder') {
      const meta = Object.assign({}, items[idx].meta && typeof items[idx].meta === 'object' ? items[idx].meta : {}, { dismissedBy: actor });
      items[idx] = Object.assign({}, items[idx], { dismissed: true, read: true, dismissedAt: new Date().toISOString(), updatedAt: new Date().toISOString(), meta });
      const stats = await writeAdminCollection(req, collection, items);
      audit(req, { type: 'notification.dismissed', summary: 'Notification ' + id + ' dismissed', targetType: 'notification', targetId: id, meta: { actor } });
      res.json({ ok: true, collection, id, item: items[idx], updatedAt: stats.updatedAt, dismissed: true });
      return;
    }
    audit(req, { type: 'notification.deleted', summary: 'Notification ' + id + ' deleted', targetType: 'notification', targetId: id, meta: { actor } });
  }
  items.splice(idx, 1);
  if (collection === 'leads') markNotificationDataDirty('lead-deleted');
  const stats = await writeAdminCollection(req, collection, items);
  res.json({ ok: true, collection, id, updatedAt: stats.updatedAt });
}));

/* --------------------------------------------------- file uploads */

const UPLOAD_DIR = path.join(ROOT, 'data', 'uploads');
const UPLOAD_MAX_BYTES = 5 * 1024 * 1024; // 5 MB decoded
const UPLOAD_MIME = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx'
};

function safeUploadName(name) {
  const base = String(name || 'file').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');
  return (base || 'file').slice(0, 120);
}

async function ensureUploadDir() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

app.post('/api/admin/uploads', requireSession, requireRole('staff', 'admin', 'super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  const body = req.body || {};
  const filename = safeUploadName(body.filename || body.name || 'document');
  const contentType = String(body.contentType || body.mimeType || '').toLowerCase().trim();
  const ext = UPLOAD_MIME[contentType];
  if (!ext) {
    res.status(400).json({ error: 'Unsupported file type. Allowed: PDF, JPG, PNG, WEBP, TXT, CSV, DOC, DOCX, XLS, XLSX.' });
    return;
  }
  const b64 = String(body.dataBase64 || body.data || '').replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!b64) { res.status(400).json({ error: 'Missing file data.' }); return; }
  let buf;
  try { buf = Buffer.from(b64, 'base64'); } catch (e) { res.status(400).json({ error: 'Invalid file data.' }); return; }
  if (!buf || !buf.length) { res.status(400).json({ error: 'File is empty.' }); return; }
  if (buf.length > UPLOAD_MAX_BYTES) { res.status(400).json({ error: 'File is too large (max 5 MB).' }); return; }
  // Basic magic-byte validation to reduce disguised uploads.
  const sig = buf.subarray(0, 8);
  const isPdf = sig[0] === 0x25 && sig[1] === 0x50 && sig[2] === 0x44 && sig[3] === 0x46;
  const isJpeg = sig[0] === 0xFF && sig[1] === 0xD8 && sig[2] === 0xFF;
  const isPng = sig[0] === 0x89 && sig[1] === 0x50 && sig[2] === 0x4E && sig[3] === 0x47;
  const isWebp = buf.length > 12 && sig[0] === 0x52 && sig[1] === 0x49 && sig[2] === 0x46 && sig[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50;
  const isZip = sig[0] === 0x50 && sig[1] === 0x4B;
  const isOle = sig[0] === 0xD0 && sig[1] === 0xCF && sig[2] === 0x11 && sig[3] === 0xE0;
  const isTextLike = !buf.subarray(0, 512).includes(0);
  const mimeOk = (
    (contentType === 'application/pdf' && isPdf) ||
    (contentType === 'image/jpeg' && isJpeg) ||
    (contentType === 'image/png' && isPng) ||
    (contentType === 'image/webp' && isWebp) ||
    (contentType === 'text/plain' && isTextLike) ||
    (contentType === 'text/csv' && isTextLike) ||
    (contentType === 'application/msword' && isOle) ||
    (contentType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' && isZip) ||
    (contentType === 'application/vnd.ms-excel' && isOle) ||
    (contentType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' && isZip)
  );
  if (!mimeOk) { res.status(400).json({ error: 'File content does not match the declared file type.' }); return; }

  const id = 'UPL-' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(3).toString('hex').toUpperCase();
  const storedName = id + '-' + filename.replace(/\.[^.]+$/, '') + '.' + ext;
  let stored = false;
  let storage = 'metadata';
  let url = '';

  // Local/dev disk storage. Vercel/serverless filesystems are ephemeral; do not silently lose documents in production.
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (IS_PRODUCTION || isServerless) {
    res.status(503).json({ error: 'Durable document storage is not configured for this deployment. Configure S3/Supabase Storage/Vercel Blob before uploading production documents.' });
    return;
  }
  try {
    await ensureUploadDir();
    const outPath = path.join(UPLOAD_DIR, storedName);
    await fs.writeFile(outPath, buf);
    stored = true;
    storage = 'local';
    url = '/api/admin/uploads/' + encodeURIComponent(storedName);
  } catch (err) {
    console.warn('[upload] disk write failed:', err && err.message ? err.message : err);
    res.status(503).json({ error: 'File storage failed. Please try again or configure durable storage.' });
    return;
  }

  const now = new Date().toISOString();
  const file = {
    id,
    filename,
    storedName: stored ? storedName : null,
    contentType,
    size: buf.length,
    storage,
    url: url || null,
    uploadedAt: now,
    uploadedBy: (req.session && (req.session.email || req.session.userId)) || ''
  };

  // Optionally attach/create a document record
  let document = null;
  const documentId = validate.text(body.documentId, 80);
  const shouldCreateDoc = body.createDocument === true || String(body.createDocument || '').toLowerCase() === 'true';
  if (store.adminData && store.setAdminCollection && (documentId || shouldCreateDoc)) {
    try {
      const items = await readAdminCollection('documents');
      if (documentId) {
        const idx = items.findIndex((d) => d && String(d.id) === documentId);
        if (idx !== -1) {
          items[idx] = Object.assign({}, items[idx], {
            file,
            url: file.url || items[idx].url || '',
            filename: file.filename,
            contentType: file.contentType,
            size: file.size,
            storage: file.storage,
            status: items[idx].status || 'Received',
            updatedAt: now
          });
          document = items[idx];
          await writeAdminCollection(req, 'documents', items);
        }
      }
      if (!document && shouldCreateDoc) {
        document = applyCollectionRules('documents', {
          id: makeItemId('DOC'),
          title: validate.text(body.title, 200) || filename,
          type: validate.text(body.type || body.docType, 80),
          linkedTo: validate.text(body.linkedTo, 120),
          status: validate.text(body.status, 40) || 'Received',
          notes: validate.text(body.notes, 1000),
          file,
          url: file.url || '',
          filename: file.filename,
          contentType: file.contentType,
          size: file.size,
          storage: file.storage,
          createdAt: now,
          updatedAt: now
        }, null, req.session);
        items.unshift(document);
        if (items.length > 2000) items.length = 2000;
        await writeAdminCollection(req, 'documents', items);
      }
    } catch (err) {
      console.warn('[upload] document link failed:', err && err.message ? err.message : err);
    }
  }

  audit(req, { type: 'document.uploaded', summary: 'Document uploaded: ' + filename, targetType: 'upload', targetId: file.id, meta: { filename, size: file.size, contentType, storage, documentId: document ? document.id : (documentId || '') } });
  res.status(201).json({ ok: true, file, document, storage });
}));

app.get('/api/admin/uploads/:file', requireSession, requireRole('staff', 'admin', 'super_admin'), asyncRoute(async (req, res) => {
  const name = String(req.params.file || '');
  if (!/^[A-Za-z0-9._-]+$/.test(name) || name.includes('..')) {
    res.status(400).json({ error: 'Invalid file name.' });
    return;
  }
  const full = path.join(UPLOAD_DIR, name);
  const resolved = path.resolve(full);
  const base = path.resolve(UPLOAD_DIR);
  if (!resolved.startsWith(base + path.sep)) {
    res.status(400).json({ error: 'Invalid file path.' });
    return;
  }
  try {
    await fs.access(resolved, fsSync.constants.R_OK);
  } catch (e) {
    res.status(404).json({ error: 'File not found. It may have expired on ephemeral storage.' });
    return;
  }
  res.sendFile(resolved);
}));

/* --------------------------------------------------- password & users */

async function pwRateLimited(key, limit, windowMs) {
  const r = await takeRateLimit('pw:' + String(key || 'unknown'), limit || 10, windowMs || 15 * 60 * 1000);
  return !r.allowed;
}

function validatePassword(pw) {
  const s = String(pw || '');
  if (s.length < 10) return 'Password must be at least 10 characters.';
  if (s.length > 200) return 'Password is too long.';
  if (!/[A-Za-z]/.test(s) || !/[0-9]/.test(s)) return 'Password must include at least one letter and one number.';
  return null;
}

function normalizeRole(role) {
  const r = String(role || '').toLowerCase();
  if (['advisor', 'staff', 'admin', 'super_admin'].includes(r)) return r;
  return null;
}

function userPublic(user) {
  return auth.publicUser ? auth.publicUser(user) : { id: user.id, email: user.email, role: user.role, active: user.active !== false };
}

app.post('/api/change-password', requireSession, requireCsrf, asyncRoute(async (req, res) => {
  const ip = verifiedClientIp(req);
  if (await pwRateLimited(ip, 12, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    return;
  }
  const currentPassword = String((req.body && req.body.currentPassword) || '');
  const newPassword = String((req.body && req.body.newPassword) || '');
  const pwErr = validatePassword(newPassword);
  if (pwErr) { res.status(400).json({ error: pwErr }); return; }

  let user = req.session.userId && store.findUserById ? await store.findUserById(req.session.userId) : null;
  if (!user && store.findUserByEmail) user = await store.findUserByEmail(req.session.email);
  if (!user || user.active === false) { res.status(401).json({ error: 'User account not found.' }); return; }
  if (!auth.verifyPassword(user, currentPassword)) {
    auth.noteFailedAttempt(ip);
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  if (auth.verifyPassword(user, newPassword)) {
    res.status(400).json({ error: 'New password must be different from the current password.' });
    return;
  }
  auth.setPassword(user, newPassword);
  await store.upsertUser(user);
  await auth.revokeAllForEmail(user.email);
  audit(req, { type: 'auth.password_changed', summary: 'User changed password', targetType: 'user', targetId: user.id });
  const issued = await auth.issue(user.email, user.role || 'admin', { userId: user.id, ip, userAgent: req.get('user-agent') || '' });
  res.setHeader('Set-Cookie', auth.cookieHeader(issued.token, { maxAgeMs: auth.SESSION_TTL_MS, secure: cookieSecure(req) }));
  res.json(Object.assign({ ok: true, csrfToken: issued.csrfToken, expiresIn: auth.SESSION_TTL_MS }, userPublic(user)));
}));

app.post('/api/forgot-password', asyncRoute(async (req, res) => {
  const ip = verifiedClientIp(req);
  if (await pwRateLimited('forgot:' + ip, 6, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many requests. Please try again later.' });
    return;
  }
  const email = String((req.body && req.body.email) || '').trim().toLowerCase().slice(0, 254);
  const generic = { ok: true, message: 'If an account exists for that email, a password reset link has been sent.' };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !store.findUserByEmail) { res.json(generic); return; }
  if (await pwRateLimited('forgot-email:' + email, 5, 15 * 60 * 1000)) {
    console.warn('[auth] Password reset rate-limited for email');
    res.json(generic);
    return;
  }
  const user = await store.findUserByEmail(email);
  if (!user || user.active === false) { res.json(generic); return; }
  const rt = auth.makeResetToken();
  user.resetToken = rt.tokenHash;
  user.resetExpiresAt = rt.expiresAt;
  await store.upsertUser(user);
  const resetPath = '/admin.html?reset=' + encodeURIComponent(rt.token);
  const resetUrl = (mailer && mailer.absoluteResetUrl) ? mailer.absoluteResetUrl(resetPath, req) : resetPath;
  let mailResult = { sent: false, configured: false };
  if (mailer && mailer.isConfigured && mailer.isConfigured()) {
    mailResult = await mailer.sendPasswordReset({ to: user.email, name: user.name, resetUrl, expiresAt: rt.expiresAt }).catch(() => ({ sent: false, fallback: true, reason: 'send_exception' }));
    mailResult.configured = true;
  }
  const emailSent = !!mailResult.sent;
  const emailConfigured = !!(mailer && mailer.isConfigured && mailer.isConfigured());
  if (IS_PRODUCTION && !emailSent) {
    console.warn('[auth] Password reset requested in production but email was not delivered (configured=' + emailConfigured + ', reason=' + (mailResult.reason || 'unknown') + ') for', user.email);
  }
  audit(req, { type: 'auth.forgot_password', actorEmail: user.email, summary: 'Password reset requested', targetType: 'user', targetId: user.id, meta: { emailSent, emailConfigured, reason: mailResult.reason || null } });
  if (!IS_PRODUCTION) console.log('[auth] Password reset requested for', user.email, 'expires', rt.expiresAt, 'emailSent=' + emailSent, 'emailConfigured=' + emailConfigured);
  else console.log('[auth] Password reset requested', 'emailSent=' + emailSent, 'emailConfigured=' + emailConfigured);
  if (!IS_PRODUCTION) {
    res.json(Object.assign({}, generic, { devResetToken: rt.token, devResetUrl: resetPath, resetUrl, expiresAt: rt.expiresAt, emailSent, emailConfigured }));
  } else {
    // In production do not expose tokens or internal mail configuration status.
    res.json(generic);
  }
}));

app.post('/api/verify-reset-otp', asyncRoute(async (req, res) => {
  const ip = verifiedClientIp(req);
  if (await pwRateLimited('reset-verify:' + ip, 10, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    return;
  }
  const email = String((req.body && req.body.email) || '').trim().toLowerCase().slice(0, 254);
  const otp = String((req.body && req.body.otp) || '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !otp || otp.length > 12 || !store.findUserByEmail) {
    res.status(400).json({ error: 'Invalid code or email.' });
    return;
  }
  if (await pwRateLimited('reset-verify-email:' + email, 10, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    return;
  }
  const user = await store.findUserByEmail(email);
  if (!user || user.active === false) { res.status(400).json({ error: 'Invalid or expired code.' }); return; }
  const exp = user.resetExpiresAt ? Date.parse(user.resetExpiresAt) : 0;
  if (!exp || exp <= Date.now() || !user.resetToken) {
    if (user && (user.resetToken || user.resetExpiresAt)) { user.resetToken = null; user.resetExpiresAt = null; await store.upsertUser(user); }
    res.status(400).json({ error: 'Invalid or expired code.' });
    return;
  }
  const otpHash = auth.hashResetToken(otp);
  if (String(user.resetToken) !== otpHash) {
    res.status(400).json({ error: 'Invalid or expired code.' });
    return;
  }
  // OTP is valid: issue a short-lived verified reset token (separate from OTP).
  const verifiedToken = crypto.randomBytes(24).toString('base64url');
  user.resetToken = auth.hashResetToken(verifiedToken);
  user.resetExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  await store.upsertUser(user);
  audit(req, { type: 'auth.reset_otp_verified', actorEmail: user.email, summary: 'Password reset OTP verified', targetType: 'user', targetId: user.id });
  res.json({ ok: true, resetToken: verifiedToken, message: 'Code verified. You can now set a new password.' });
}));

app.post('/api/reset-password', asyncRoute(async (req, res) => {
  const ip = verifiedClientIp(req);
  if (await pwRateLimited('reset:' + ip, 10, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    return;
  }
  const token = String((req.body && req.body.token) || '').trim();
  const newPassword = String((req.body && req.body.newPassword) || '');
  const pwErr = validatePassword(newPassword);
  if (pwErr) { res.status(400).json({ error: pwErr }); return; }
  if (!token || token.length > 512 || !store.findUserByResetToken) { res.status(400).json({ error: 'Invalid or expired reset link.' }); return; }
  const user = await store.findUserByResetToken(token);
  if (!user || user.active === false) { res.status(400).json({ error: 'Invalid or expired reset link.' }); return; }
  const exp = user.resetExpiresAt ? Date.parse(user.resetExpiresAt) : 0;
  if (!exp || exp <= Date.now()) {
    user.resetToken = null; user.resetExpiresAt = null;
    await store.upsertUser(user);
    res.status(400).json({ error: 'This reset link has expired. Please request a new one.' });
    return;
  }
  if (auth.verifyPassword(user, newPassword)) {
    res.status(400).json({ error: 'New password must be different from your current password.' });
    return;
  }
  auth.setPassword(user, newPassword);
  await store.upsertUser(user);
  await auth.revokeAllForEmail(user.email);
  audit(req, { type: 'auth.password_reset', actorEmail: user.email, summary: 'Password reset completed', targetType: 'user', targetId: user.id });
  res.json({ ok: true, message: 'Password updated. You can now sign in.' });
}));

app.get('/api/users', requireSession, requireRole('super_admin', 'admin'), asyncRoute(async (req, res) => {
  const users = store.listUsers ? await store.listUsers() : [];
  res.json({ users: users.map(userPublic) });
}));

app.get('/api/audit', requireSession, requireRole('super_admin', 'admin'), asyncRoute(async (req, res) => {
  if (!store.listAudit) { res.json({ entries: [] }); return; }
  const limit = Math.max(1, Math.min(Number(req.query.limit) || 100, 500));
  const type = req.query.type ? String(req.query.type) : '';
  const q = validate.text(req.query.q, 120).toLowerCase();
  let entries = await store.listAudit({ limit: q ? 500 : limit, type: type || undefined });
  if (q) {
    entries = entries.filter((e) => {
      const hay = [e && e.type, e && e.summary, e && e.actorEmail, e && e.targetType, e && e.targetId].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    }).slice(0, limit);
  }
  res.json({ entries, count: entries.length, limit });
}));

app.get('/api/sessions', requireSession, requireRole('staff', 'admin', 'super_admin'), asyncRoute(async (req, res) => {
  const isAdmin = roleAtLeast(req.session.role || 'advisor', 'admin');
  const scopeAll = isAdmin && String(req.query.scope || '') === 'all';
  const currentToken = req.authToken || auth.tokenFrom(req);
  let sessions;
  if (scopeAll) {
    sessions = auth.listSessions ? auth.listSessions({ currentToken }) : [];
  } else {
    sessions = auth.listSessions ? auth.listSessions({ email: req.session.email, currentToken }) : [];
  }
  res.json({ sessions });
}));

app.post('/api/sessions/revoke-others', requireSession, requireCsrf, asyncRoute(async (req, res) => {
  const currentToken = req.authToken || auth.tokenFrom(req);
  const count = auth.revokeOthersForEmail ? await auth.revokeOthersForEmail(req.session.email, currentToken) : 0;
  audit(req, { type: 'session.revoke_others', summary: 'Revoked ' + count + ' other session(s)', targetType: 'user', targetId: req.session.userId || '' , meta: { count } });
  res.json({ ok: true, revoked: count });
}));

app.delete('/api/sessions/:id', requireSession, requireCsrf, asyncRoute(async (req, res) => {
  const id = String(req.params.id || '');
  const actorRole = req.session.role || 'advisor';
  const isAdmin = roleAtLeast(actorRole, 'admin');
  const currentToken = req.authToken || auth.tokenFrom(req);
  // Find session info for authorization/audit
  const all = auth.listSessions ? auth.listSessions({ currentToken }) : [];
  const target = all.find((s) => s && s.id === id);
  if (!target) {
    // Try scoped to own if not found globally (for non-admin, listSessions all not called)
    const own = auth.listSessions ? auth.listSessions({ email: req.session.email, currentToken }) : [];
    const ownTarget = own.find((s) => s && s.id === id);
    if (!ownTarget) { res.status(404).json({ error: 'Session not found.' }); return; }
    if (ownTarget.current) { res.status(400).json({ error: 'Use sign out to end your current session.' }); return; }
    const result = await auth.revokeById(id, currentToken);
    if (!result || result.revoked === false) { res.status(400).json({ error: result && result.reason === 'current' ? 'Use sign out to end your current session.' : 'Could not revoke session.' }); return; }
    audit(req, { type: 'session.revoked', summary: 'Revoked session', targetType: 'session', targetId: id, meta: { targetEmail: ownTarget.email } });
    res.json({ ok: true });
    return;
  }
  const targetEmail = String(target.email || '').toLowerCase();
  const actorEmail = String(req.session.email || '').toLowerCase();
  const isOwn = targetEmail && targetEmail === actorEmail;
  if (!isAdmin && !isOwn) {
    res.status(403).json({ error: 'You do not have permission to revoke this session.' });
    return;
  }
  // Prevent lower-privileged admins from revoking sessions of higher/equal privileged users (super_admin can manage all).
  if (!isOwn && actorRole !== 'super_admin') {
    const targetRole = String(target.role || 'advisor');
    if ((ROLE_RANK[actorRole] || 0) <= (ROLE_RANK[targetRole] || 0)) {
      res.status(403).json({ error: 'You do not have permission to revoke sessions for this user.' });
      return;
    }
  }
  if (target.current) { res.status(400).json({ error: 'Use sign out to end your current session.' }); return; }
  const result = await auth.revokeById(id, currentToken);
  if (!result || result.revoked === false) { res.status(400).json({ error: 'Could not revoke session.' }); return; }
  audit(req, { type: 'session.revoked', summary: 'Revoked session for ' + (target.email || ''), targetType: 'session', targetId: id, meta: { targetEmail: target.email } });
  res.json({ ok: true });
}));

app.post('/api/users/:id/revoke-sessions', requireSession, requireRole('super_admin', 'admin'), requireCsrf, asyncRoute(async (req, res) => {
  const user = await store.findUserById(String(req.params.id || ''));
  if (!user) { res.status(404).json({ error: 'User not found.' }); return; }
  const actorRole = req.session.role || 'advisor';
  const actorEmail = String(req.session.email || '').toLowerCase();
  const targetEmail = String(user.email || '').toLowerCase();
  const keepCurrent = targetEmail && targetEmail === actorEmail;
  if (!keepCurrent && actorRole !== 'super_admin') {
    const targetRole = String(user.role || 'advisor');
    if ((ROLE_RANK[actorRole] || 0) <= (ROLE_RANK[targetRole] || 0)) {
      res.status(403).json({ error: 'You do not have permission to revoke sessions for this user.' });
      return;
    }
  }
  const currentToken = req.authToken || auth.tokenFrom(req);
  let count = 0;
  if (keepCurrent && auth.revokeOthersForEmail) {
    count = await auth.revokeOthersForEmail(user.email, currentToken);
  } else if (auth.revokeAllForEmail) {
    await auth.revokeAllForEmail(user.email);
    count = -1; // unknown/all
  }
  audit(req, { type: 'session.revoke_user', summary: 'Revoked sessions for ' + user.email, targetType: 'user', targetId: user.id, meta: { keepCurrent } });
  res.json({ ok: true, revoked: count, keepCurrent });
}));

app.get('/api/admin/export', requireSession, requireRole('super_admin'), asyncRoute(async (req, res) => {
  const content = await store.content();
  const admin = await store.adminData();
  const enquiries = await store.listEnquiries();
  const users = store.listUsers ? await store.listUsers() : [];
  const auditEntries = store.listAudit ? await store.listAudit({ limit: 500 }) : [];
  const stats = await store.stats();
  const desc = typeof store.describe === 'function' ? store.describe() : { backend: store.BACKEND || 'unknown' };
  const safeUsers = users.map((u) => userPublic(u));
  audit(req, { type: 'admin.export', summary: 'Exported system data', targetType: 'system', targetId: 'export' });
  res.json({
    ok: true,
    exportedAt: new Date().toISOString(),
    backend: desc.backend,
    stats,
    content,
    admin,
    enquiries,
    users: safeUsers,
    audit: auditEntries
  });
}));

app.post('/api/users', requireSession, requireRole('super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').trim().slice(0, 120);
  const role = normalizeRole(body.role) || 'staff';
  const password = String(body.password || '');
  const pwErr = validatePassword(password);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { res.status(400).json({ error: 'A valid email address is required.' }); return; }
  if (pwErr) { res.status(400).json({ error: pwErr }); return; }
  const existing = await store.findUserByEmail(email);
  if (existing) { res.status(409).json({ error: 'A user with this email already exists.' }); return; }
  const user = {
    id: auth.randomId('USR'),
    email,
    name,
    role,
    active: body.active !== false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLoginAt: null,
    resetToken: null,
    resetExpiresAt: null,
    passwordChangedAt: null
  };
  auth.setPassword(user, password);
  await store.upsertUser(user);
  audit(req, { type: 'user.created', summary: 'User created: ' + email, targetType: 'user', targetId: user.id, meta: { role: user.role } });
  res.status(201).json({ ok: true, user: userPublic(user) });
}));

app.patch('/api/users/:id', requireSession, requireRole('super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  const user = await store.findUserById(String(req.params.id || ''));
  if (!user) { res.status(404).json({ error: 'User not found.' }); return; }
  const body = req.body || {};
  if (typeof body.name === 'string') user.name = body.name.trim().slice(0, 120);
  if (typeof body.role === 'string') {
    const role = normalizeRole(body.role);
    if (!role) { res.status(400).json({ error: 'Invalid role.' }); return; }
    // prevent demoting the last super_admin
    if (user.role === 'super_admin' && role !== 'super_admin') {
      const users = await store.listUsers();
      const supers = users.filter((u) => u.role === 'super_admin' && u.active !== false && u.id !== user.id);
      if (supers.length === 0) { res.status(400).json({ error: 'At least one active super admin is required.' }); return; }
    }
    user.role = role;
  }
  if (typeof body.active === 'boolean') {
    if (user.active !== false && body.active === false) {
      const users = await store.listUsers();
      const supers = users.filter((u) => u.role === 'super_admin' && u.active !== false && u.id !== user.id);
      if (user.role === 'super_admin' && supers.length === 0) { res.status(400).json({ error: 'At least one active super admin is required.' }); return; }
      await auth.revokeAllForEmail(user.email);
    }
    user.active = body.active;
  }
  if (typeof body.password === 'string' && body.password) {
    const pwErr = validatePassword(body.password);
    if (pwErr) { res.status(400).json({ error: pwErr }); return; }
    auth.setPassword(user, body.password);
    await auth.revokeAllForEmail(user.email);
  }
  await store.upsertUser(user);
  audit(req, { type: 'user.updated', summary: 'User updated: ' + user.email, targetType: 'user', targetId: user.id, meta: { role: user.role, active: user.active !== false } });
  res.json({ ok: true, user: userPublic(user) });
}));

app.delete('/api/users/:id', requireSession, requireRole('super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  const id = String(req.params.id || '');
  const user = await store.findUserById(id);
  if (!user) { res.status(404).json({ error: 'User not found.' }); return; }
  if (req.session && req.session.userId === id) { res.status(400).json({ error: 'You cannot delete your own account.' }); return; }
  if (user.role === 'super_admin') {
    const users = await store.listUsers();
    const supers = users.filter((u) => u && u.role === 'super_admin' && u.active !== false && u.id !== id);
    if (supers.length === 0) { res.status(400).json({ error: 'At least one super admin is required.' }); return; }
  }
  await auth.revokeAllForEmail(user.email);
  await store.deleteUser(id);
  audit(req, { type: 'user.deleted', summary: 'User deleted: ' + user.email, targetType: 'user', targetId: id });
  res.json({ ok: true });
}));

app.post('/api/users/:id/reset-token', requireSession, requireRole('super_admin'), requireCsrf, asyncRoute(async (req, res) => {
  const user = await store.findUserById(String(req.params.id || ''));
  if (!user) { res.status(404).json({ error: 'User not found.' }); return; }
  const rt = auth.makeResetToken();
  user.resetToken = rt.tokenHash;
  user.resetExpiresAt = rt.expiresAt;
  await store.upsertUser(user);
  const resetPath = '/admin.html?reset=' + encodeURIComponent(rt.token);
  const resetUrl = (mailer && mailer.absoluteResetUrl) ? mailer.absoluteResetUrl(resetPath, req) : resetPath;
  let emailSent = false;
  if (mailer && mailer.isConfigured && mailer.isConfigured()) {
    const mailResult = await mailer.sendPasswordReset({ to: user.email, name: user.name, resetUrl, expiresAt: rt.expiresAt }).catch(() => ({ sent: false }));
    emailSent = !!(mailResult && mailResult.sent);
  }
  audit(req, { type: 'user.reset_token_generated', summary: 'Reset token generated for ' + user.email, targetType: 'user', targetId: user.id, meta: { emailSent } });
  if (!IS_PRODUCTION) console.log('[auth] Reset token generated for', user.email, 'expires', rt.expiresAt, 'emailSent=' + emailSent);
  else console.log('[auth] Reset token generated', 'emailSent=' + emailSent);
  res.json({ ok: true, user: userPublic(user), resetToken: rt.token, resetUrl: resetPath, absoluteResetUrl: resetUrl, expiresAt: rt.expiresAt, emailSent });
}));

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Unknown API route.' });
});

/* --------------------------------------------------------------- static */

const PRIVATE_PATHS = [
  /^\/server(\/|$)/i,
  /^\/data(\/|$)/i,
  /^\/node_modules(\/|$)/i,
  /^\/\.git(\/|$)/i,
  /^\/\.env(\.|$)/i,
  /^\/package(-lock)?\.json$/i,
  /^\/[^/]+\.md$/i
];

app.use((req, res, next) => {
  if (PRIVATE_PATHS.some((pattern) => pattern.test(req.path))) {
    res.status(404).type('text/plain').send('Not found');
    return;
  }
  next();
});

// Render unique, crawlable metadata for valid public detail pages.
const CALCULATOR_SEO = {
  emi: { title: 'EMI Calculator', description: 'Estimate monthly loan repayments using an illustrative amount, interest rate and tenure. Results are not a lender quote or approval.' },
  affordability: { title: 'Loan Affordability Calculator', description: 'Estimate an indicative borrowing range from monthly income and existing EMIs. Actual eligibility depends on lender assessment.' },
  'down-payment': { title: 'Down Payment Calculator', description: 'Estimate the loan amount and EMI after a chosen property down payment. Figures are illustrative and subject to lender terms.' },
  'balance-transfer': { title: 'Balance Transfer Calculator', description: 'Compare indicative EMI and interest scenarios before a balance transfer. Fees and lender terms must be checked separately.' },
  prepayment: { title: 'Prepayment Calculator', description: 'Estimate how additional monthly payments may affect loan tenure and interest. Actual prepayment rules depend on the lender.' },
  tenure: { title: 'Loan Tenure Calculator', description: 'Estimate a possible repayment period from loan amount, interest rate and monthly EMI. Results are illustrative only.' },
  'buy-vs-rent': { title: 'Buy vs Rent Calculator', description: 'Compare illustrative buying and renting costs using your assumptions. Property values, rent and future costs can change.' },
  'home-loan-tax-saving': { title: 'Home Loan Tax Saving Calculator', description: 'Explore an illustrative home-loan tax calculation. Tax treatment depends on current law and your individual circumstances.' }
};

function seoText(value, fallback) {
  const text = String(value || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
  return text || fallback;
}

function escapeSeoHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function withDetailMetadata(html, metadata) {
  const title = escapeSeoHtml(metadata.title);
  const description = escapeSeoHtml(metadata.description.slice(0, 180));
  const canonical = escapeSeoHtml(metadata.canonical);
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, '<title>' + title + '</title>')
    .replace(/<meta name="description" content="[^"]*"\s*\/?\s*>/i, '<meta name="description" content="' + description + '" />')
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?\s*>/i, '<link rel="canonical" href="' + canonical + '" />')
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?\s*>/i, '<meta property="og:title" content="' + title + '" />')
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?\s*>/i, '<meta property="og:description" content="' + description + '" />')
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?\s*>/i, '<meta property="og:url" content="' + canonical + '" />');
}

app.get(['/loan-detail.html', '/lender-detail.html', '/guide.html', '/calculator.html'], async (req, res, next) => {
  try {
    const route = req.path.toLowerCase();
    const queryKey = route === '/loan-detail.html' ? 'product' : route === '/lender-detail.html' ? 'lender' : route === '/guide.html' ? 'guide' : 'tool';
    const slug = String(req.query[queryKey] || (route === '/calculator.html' ? 'emi' : '')).trim();
    if (!slug) return next();

    let metadata;
    let templateName = path.basename(route);
    if (route === '/calculator.html') {
      const calculator = CALCULATOR_SEO[slug];
      if (calculator) {
        metadata = {
          title: calculator.title + ' | AS Financial Services & Solutions',
          description: calculator.description,
          canonical: SEO_ORIGIN + '/calculator.html?tool=' + encodeURIComponent(slug)
        };
      }
    } else {
      const { pathToFileURL } = require('node:url');
      const contentPath = path.join(ROOT, 'site', 'public', 'assets', 'js', 'content.js');
      const mod = await import(pathToFileURL(contentPath).href);
      let item = null;
      if (route === '/loan-detail.html') item = (mod.PRODUCTS || []).find((entry) => entry && entry.slug === slug);
      if (route === '/lender-detail.html') item = (mod.LENDERS || []).find((entry) => entry && entry.slug === slug);
      if (route === '/guide.html') {
        item = (mod.GUIDES || []).find((entry) => entry && entry.slug === slug) || null;
        if (!item && store && store.getContent) {
          const content = await store.getContent();
          const posts = Array.isArray(content && content.posts) ? content.posts : [];
          item = posts.find((entry) => entry && entry.slug === slug) || null;
        }
      }
      if (item && route === '/loan-detail.html') {
        metadata = {
          title: item.title + ' in Hyderabad | AS Financial Services',
          description: seoText(item.title + ': ' + (item.description || item.detailOverview || item.bullets && item.bullets.join(', ')) + '. Explore options with AS Financial Services in Hyderabad. Eligibility and approval depend on lender policy.', 'Explore ' + item.title + ' options with AS Financial Services in Hyderabad. Eligibility and approval depend on lender policy.'),
          canonical: SEO_ORIGIN + '/loan-detail.html?product=' + encodeURIComponent(slug)
        };
      } else if (item && route === '/lender-detail.html') {
        metadata = {
          title: item.name + ' | AS Financial Lender Directory',
          description: seoText('Explore the published ' + item.name + ' lender profile (' + (item.category || 'lender') + ') with AS Financial Services. Rates, fees, eligibility and approval depend on lender policy.'),
          canonical: SEO_ORIGIN + '/lender-detail.html?lender=' + encodeURIComponent(slug)
        };
      } else if (item && route === '/guide.html') {
        metadata = {
          title: item.title + ' | AS Financial Guides',
          description: seoText(item.excerpt || item.description, 'Read financial guidance from AS Financial Services. Requirements and outcomes depend on lender policy and your circumstances.'),
          canonical: SEO_ORIGIN + '/guide.html?guide=' + encodeURIComponent(slug)
        };
      }
    }

    if (!metadata) {
      res.setHeader('X-Robots-Tag', 'noindex, follow');
      return res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'), (error) => {
        if (error) res.status(404).type('text/plain').send('Not found');
      });
    }

    const html = await fs.readFile(path.join(PUBLIC_DIR, templateName), 'utf8');
    res.setHeader('X-Robots-Tag', 'index, follow');
    res.type('html').send(withDetailMetadata(html, metadata));
  } catch (error) {
    next(error);
  }
});

// Clean URLs: /loans -> loans.html
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (path.extname(req.path)) return next();
  const name = req.path === '/' ? 'index' : req.path.replace(/\/+$/, '');
  res.sendFile(path.join(PUBLIC_DIR, name + '.html'), (error) => {
    if (error) next();
  });
});

app.use(express.static(PUBLIC_DIR, {
  dotfiles: 'ignore',
  extensions: ['html'],
  etag: true,
  setHeaders(res, filePath) {
    if (filePath.endsWith('.webmanifest')) res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    if (filePath.endsWith('.ico')) res.setHeader('Content-Type', 'image/x-icon');
  }
}));

app.use((req, res) => {
  res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'), (error) => {
    if (error) res.type('text/plain').send('Not found');
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error instanceof validate.HttpError ? error.status : (error.status || 500);
  if (status >= 500) console.error('[error]', error);
  if (req.path.startsWith('/api/')) {
    if (status >= 500) {
      const msg = error && error.message ? String(error.message) : 'Server error';
      console.error('[api-500]', req.method, req.path, msg);
      res.status(500).json({ error: 'An unexpected server error occurred. Please try again later.' });
      return;
    }
    res.status(status).json({ error: error.message });
    return;
  }
  res.status(status).type('text/plain').send(status >= 500 ? 'Something went wrong.' : error.message);
});

/* ---------------------------------------------------------------- boot */

let bootPromise = null;

async function boot(options) {
  if (bootPromise) return bootPromise;
  bootPromise = (async () => {
    if (BOOT_FATAL) throw new Error(BOOT_FATAL);
    await store.load();

    if (typeof store.listUsers === 'function') {
      await ensureBootstrapUser();
    }

    if (typeof auth.init === 'function') {
      const sessionPersistence = (store.allSessions && store.saveSession && store.deleteSession)
        ? {
            loadAll: () => store.allSessions(),
            loadOne: (token) => store.getSession ? store.getSession(token) : Promise.resolve(null),
            save: (token, session) => store.saveSession(token, session),
            remove: (token) => store.deleteSession(token),
            removeExpired: () => store.deleteExpiredSessions ? store.deleteExpiredSessions() : Promise.resolve()
          }
        : null;
      const securityPersistence = (store.getSecurityState && store.setSecurityState)
        ? {
            load: () => store.getSecurityState(),
            save: (state) => store.setSecurityState(state)
          }
        : null;
      await auth.init(sessionPersistence, securityPersistence);
    }

    if (typeof store.listUsers === 'function') {
      await removeLegacyAdminUsers();
    }

    if (store.getSecurityState) {
      try { loadBucketsFromState(await store.getSecurityState()); } catch (e) { /* ignore */ }
    }

    const stats = await store.stats();
    const desc = typeof store.describe === 'function' ? store.describe() : { backend: store.BACKEND || 'unknown', location: '' };

    const opts = options || {};
    if (opts.listen !== false) {
      // Ambak rate sync (best-effort): refresh on boot and then periodically.
ambakRates.refresh(false).catch((e) => console.warn('[ambak-rates] initial refresh failed:', e && e.message ? e.message : e));
setInterval(() => {
  ambakRates.refresh(false).catch((e) => console.warn('[ambak-rates] scheduled refresh failed:', e && e.message ? e.message : e));
}, ambakRates.TTL_MS).unref?.();

app.listen(PORT, () => {
        console.log('');
        console.log('  AS Financial backend running');
        console.log('  Site:        http://localhost:' + PORT + '/');
        console.log('  Admin:       http://localhost:' + PORT + '/admin.html');
        console.log('  Health:      http://localhost:' + PORT + '/api/health');
        console.log('  Storage:     ' + desc.backend + (desc.location ? ' (' + desc.location + ')' : ''));
        console.log('  Content:     ' + stats.publishedTestimonials + ' published testimonials, ' +
          stats.gallery + ' posters, ' + stats.images + ' image overrides, ' + stats.enquiries + ' enquiries');
        console.log('  Admin data:  ' + (stats.leads || 0) + ' leads, ' +
          (stats.customers || 0) + ' customers, ' + (stats.documents || 0) + ' documents, ' + (stats.notifications || 0) + ' notifications, ' + (stats.users || 0) + ' users');
        console.log('');
      });
    }

    return { stats, desc };
  })().catch((error) => {
    bootPromise = null;
    throw error;
  });
  return bootPromise;
}

if (require.main === module) {
  boot().catch((error) => {
    console.error('[boot] failed to start:', error && error.message ? error.message : error);
    process.exit(1);
  });
}

module.exports = app;
module.exports.app = app;
module.exports.boot = boot;
module.exports.ready = () => boot({ listen: false });
