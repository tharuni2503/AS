'use strict';

// Best-effort Ambak home-loan rate sync.
// Source page: https://www.ambak.com/home-loans/interestrates
// This is HTML parsing (no official API). If Ambak changes structure, we keep the last known rates.

const SOURCE_URL = 'https://www.ambak.com/home-loans/interestrates';
const TTL_MS = Math.max(30 * 60 * 1000, Number(process.env.AMBAK_RATE_TTL_MS) || 6 * 60 * 60 * 1000);

const NAME_TO_SLUG = {
  'sbi': 'sbi', 'state bank of india': 'sbi',
  'hdfc': 'hdfc-bank', 'hdfc bank': 'hdfc-bank', 'hdfc ltd': 'hdfc-bank',
  'icici': 'icici-bank', 'icici bank': 'icici-bank',
  'axis': 'axis-bank', 'axis bank': 'axis-bank',
  'kotak': 'kotak-mahindra-bank', 'kotak mahindra bank': 'kotak-mahindra-bank', 'kotak bank': 'kotak-mahindra-bank',
  'bob': 'bank-of-baroda', 'bank of baroda': 'bank-of-baroda',
  'canara': 'canara-bank', 'canara bank': 'canara-bank',
  'union bank': 'union-bank-of-india', 'union bank of india': 'union-bank-of-india',
  'pnb': 'punjab-national-bank', 'punjab national bank': 'punjab-national-bank',
  'indian bank': 'indian-bank',
  'idfc first': 'idfc-first-bank', 'idfc first bank': 'idfc-first-bank', 'idfc first bank home loan': 'idfc-first-bank',
  'yes bank': 'yes-bank',
  'federal bank': 'federal-bank',
  'indusind': 'indusind-bank', 'indusind bank': 'indusind-bank',
  'bandhan': 'bandhan-bank', 'bandhan bank': 'bandhan-bank',
  'uco': 'uco-bank', 'uco bank': 'uco-bank',
  'central bank': 'central-bank-of-india', 'central bank of india': 'central-bank-of-india',
  'iob': 'indian-overseas-bank', 'indian overseas bank': 'indian-overseas-bank',
  'boi': 'bank-of-india', 'bank of india': 'bank-of-india',
  'idbi': 'idbi-bank', 'idbi bank': 'idbi-bank',
  'bank of maharashtra': 'bank-of-maharashtra',
  'bajaj': 'bajaj-finserv', 'bajaj finserv': 'bajaj-finserv', 'bajaj housing finance': 'bajaj-finserv', 'bajaj housing finance limited': 'bajaj-finserv',
  'tata capital': 'tata-capital', 'tata capital housing finance': 'tata-capital', 'tata capital limited': 'tata-capital',
  'hdb': 'hdb-financial-services', 'hdb financial services': 'hdb-financial-services',
  'l&t finance': 'l-t-finance', 'l&t housing finance': 'l-t-finance', 'l and t finance': 'l-t-finance',
  'lic housing': 'lic-housing-finance', 'lic housing finance': 'lic-housing-finance', 'lic housing finance limited': 'lic-housing-finance',
  'pnb housing': 'pnb-housing-finance', 'pnb housing finance': 'pnb-housing-finance',
  'iifl': 'iifl-finance', 'iifl finance': 'iifl-finance', 'iifl home finance': 'iifl-finance',
  'godrej capital': 'godrej-capital', 'godrej housing finance': 'godrej-capital',
  'aditya birla capital': 'aditya-birla-capital', 'aditya birla housing finance': 'aditya-birla-capital',
  'hero housing finance': 'hero-housing-finance',
  'piramal': 'piramal-capital', 'piramal capital': 'piramal-capital', 'piramal housing finance': 'piramal-capital',
  'cholamandalam': 'cholamandalam', 'cholamandalam investment and finance': 'cholamandalam',
  'india shelter': 'india-shelter', 'india shelter finance corporation': 'india-shelter'
};

const state = {
  rates: new Map(), // slug -> { rate, source, fetchedAt, name }
  lastOkAt: 0,
  lastError: '',
  promise: null
};

function normalizeName(v) {
  return String(v || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9& ]+/g, ' ').replace(/s+/g, ' ').trim();
}

function cleanRate(raw) {
  const num = Number(String(raw || '').replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num < 5 || num > 20) return null;
  const s = String(raw).trim();
  const base = s.includes('.') ? s.replace(/[^0-9.]/g, '') : String(num);
  // keep up to 2 decimals, trim trailing zeros
  const prettyNum = (Math.round(num * 100) / 100).toString();
  return prettyNum + '% p.a.*';
}

function slugForName(name) {
  const n = normalizeName(name);
  if (!n) return '';
  if (NAME_TO_SLUG[n]) return NAME_TO_SLUG[n];
  // remove common suffixes for matching
  const n2 = n.replace(/(limited|ltd|home loan|housing finance limited|housing finance|finance corporation|financial services|investment and finance|corporation)/g, ' ').replace(/s+/g, ' ').trim();
  if (NAME_TO_SLUG[n2]) return NAME_TO_SLUG[n2];
  for (const [k, v] of Object.entries(NAME_TO_SLUG)) {
    if (n === k || n2 === k) return v;
  }
  for (const [k, v] of Object.entries(NAME_TO_SLUG)) {
    if (k.length >= 4 && (n.includes(k) || k.includes(n) || n2.includes(k) || k.includes(n2))) return v;
  }
  return n2.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function decodeHtml(html) {
  return String(html || '')
    .replace(/\\u003c/gi, '<')
    .replace(/\\u003e/gi, '>')
    .replace(/\\u0026/gi, '&')
    .replace(/\\n/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
}

function parseRates(html) {
  const decoded = decodeHtml(html);
  const out = new Map();

  // 1) Parse table rows (most reliable)
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rm;
  while ((rm = rowRe.exec(decoded))) {
    const cells = [];
    const cellRe = /<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
    let cm;
    while ((cm = cellRe.exec(rm[1]))) {
      const txt = String(cm[1]).replace(/<[^>]+>/g, ' ').replace(/s+/g, ' ').trim();
      cells.push(txt);
    }
    if (cells.length < 2) continue;
    const joined = cells.join(' ').toLowerCase();
    // skip revision/comparison tables (they contain old "before" rates)
    if (joined.includes('before repo') || joined.includes('after revision') || joined.includes('current interest rate range')) continue;
    // skip revision rows like "7.25% p.a. 7.50% p.a. (+25 bps) ..."
    if (/\(\s*[+-]?\d+\s*bps\s*\)|raised from|revised to|w\.e\.f\./i.test(joined)) continue;
    const name = cells[0];
    // skip header/noise rows
    if (!name || /^(bank|lender|sr|no.|#)/i.test(name)) continue;
    if (!/(bank|finance|housing|shelter|cholamandalam|piramal|bajaj|lic|iifl|aditya|hero|godrej|tata|hdb)/i.test(name)) continue;
    // find first rate-like percentage in row (prefer first cell after name)
    let rate = null;
    for (let i = 1; i < cells.length; i++) {
      const m = String(cells[i]).match(/([0-9]+(?:.[0-9]+)?)s*%/);
      if (m) { rate = cleanRate(m[1]); if (rate) break; }
    }
    if (!rate) continue;
    const slug = slugForName(name);
    if (!slug) continue;
    // don't overwrite an existing good entry (first/main table wins)
    if (!out.has(slug)) out.set(slug, { rate, source: 'ambak', name });
  }

  // 2) Fallback: text patterns "X Bank ... 7.40%" in plain text
  const text = decoded.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const nameRe = /(State Bank of India|HDFC Bank|ICICI Bank|Axis Bank|Kotak Mahindra Bank|Bank of Baroda|Canara Bank|Union Bank of India|Punjab National Bank|Indian Bank|IDFC FIRST Bank|IDFC First Bank|Yes Bank|Federal Bank|IndusInd Bank|Bandhan Bank|UCO Bank|Central Bank of India|Indian Overseas Bank|Bank of India|IDBI Bank|Bank of Maharashtra|Bajaj Housing Finance|Tata Capital|LIC Housing Finance|PNB Housing Finance|IIFL Finance|Godrej Capital|Aditya Birla Capital|Hero Housing Finance|Piramal Capital|Cholamandalam|India Shelter Finance Corporation|HDB Financial Services|L&T Finance)/gi;
  let nm;
  while ((nm = nameRe.exec(text))) {
    const name = nm[1];
    const slug = slugForName(name);
    if (!slug || out.has(slug)) continue;
    const window = text.slice(nm.index, nm.index + 220);
    let m = window.match(/([0-9]+(?:.[0-9]+)?)s*%s*(?:p.?a|onwards)?/i);
    if (m) {
      const rate = cleanRate(m[1]);
      if (rate) out.set(slug, { rate, source: 'ambak', name });
    }
  }

  return out;
}

async function fetchRates() {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 15000) : null;
  try {
    const res = await fetch(SOURCE_URL, {
      headers: { 'user-agent': 'AS-Financial-RateSync/1.0 (+https://as-1ysm.onrender.com)' },
      signal: controller ? controller.signal : undefined
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const html = await res.text();
    const parsed = parseRates(html);
    if (!parsed.size) throw new Error('no rates parsed');
    return parsed;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function refresh(force) {
  const now = Date.now();
  if (!force && state.lastOkAt && (now - state.lastOkAt) < TTL_MS) return { ok: true, cached: true, count: state.rates.size };
  if (state.promise) return state.promise;
  state.promise = (async () => {
    try {
      const next = await fetchRates();
      const fetchedAt = new Date().toISOString();
      const map = new Map();
      for (const [slug, v] of next.entries()) map.set(slug, Object.assign({}, v, { fetchedAt }));
      state.rates = map;
      state.lastOkAt = Date.now();
      state.lastError = '';
      console.log('[ambak-rates] synced ' + map.size + ' rates');
      return { ok: true, cached: false, count: map.size };
    } catch (err) {
      state.lastError = err && err.message ? err.message : String(err);
      console.warn('[ambak-rates] sync failed:', state.lastError);
      return { ok: false, cached: true, count: state.rates.size, error: state.lastError };
    } finally {
      state.promise = null;
    }
  })();
  return state.promise;
}

function startSchedule() {
  // Fire-and-forget initial refresh, then periodic.
  refresh(true).catch(() => {});
  const handle = setInterval(() => { refresh(false).catch(() => {}); }, TTL_MS);
  if (handle && typeof handle.unref === 'function') handle.unref();
  return handle;
}

function resolveSlug(lender) {
  if (!lender || typeof lender !== 'object') return String(lender || '').trim().toLowerCase();
  const direct = String(lender.slug || '').trim().toLowerCase();
  if (direct) return direct;
  const name = lender.name || lender.n || lender.title || '';
  const slug = slugForName(name);
  return slug || normalizeName(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function getRate(slugOrLender) {
  const key = typeof slugOrLender === 'object' ? resolveSlug(slugOrLender) : String(slugOrLender || '').trim().toLowerCase();
  if (!key) return null;
  const hit = state.rates.get(key);
  if (hit) return hit.rate;
  // try normalized name->slug
  const mapped = slugForName(key) || key;
  const hit2 = state.rates.get(mapped);
  return hit2 ? hit2.rate : null;
}

function applyToLender(lender) {
  if (!lender || typeof lender !== 'object') return lender;
  const slug = resolveSlug(lender);
  const hit = slug ? (state.rates.get(slug) || state.rates.get(slugForName(slug))) : null;
  if (!hit) return Object.assign({}, lender, { rateSource: lender.rateSource || 'static', rateLocked: false });
  return Object.assign({}, lender, {
    rate: hit.rate,
    r: hit.rate,
    rateSource: 'ambak',
    rateUpdatedAt: hit.fetchedAt || null,
    rateLocked: true
  });
}

function meta() {
  return {
    source: SOURCE_URL,
    lastOkAt: state.lastOkAt ? new Date(state.lastOkAt).toISOString() : null,
    count: state.rates.size,
    lastError: state.lastError || null,
    ttlMs: TTL_MS
  };
}

module.exports = { refresh, startSchedule, getRate, applyToLender, meta, resolveSlug, SOURCE_URL, TTL_MS };

