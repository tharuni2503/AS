'use strict';

// Best-effort Ambak home-loan rate sync.
// Source page: https://www.ambak.com/home-loans/interestrates
// This is HTML parsing (no official API). If Ambak changes structure, we keep the last known rates.

const SOURCE_URL = 'https://www.ambak.com/home-loans/interestrates';
const TTL_MS = Math.max(30 * 60 * 1000, Number(process.env.AMBAK_RATE_TTL_MS) || 6 * 60 * 60 * 1000);

const MAPPINGS = [
  { slug: 'sbi', aliases: ['State Bank of India'] },
  { slug: 'hdfc-bank', aliases: ['HDFC Bank'] },
  { slug: 'icici-bank', aliases: ['ICICI Bank'] },
  { slug: 'axis-bank', aliases: ['Axis Bank'] },
  { slug: 'kotak-mahindra-bank', aliases: ['Kotak Mahindra Bank', 'Kotak Bank'] },
  { slug: 'bank-of-baroda', aliases: ['Bank of Baroda'] },
  { slug: 'canara-bank', aliases: ['Canara Bank'] },
  { slug: 'union-bank-of-india', aliases: ['Union Bank of India', 'Union bank of India'] },
  { slug: 'punjab-national-bank', aliases: ['Punjab National Bank'] },
  { slug: 'indian-bank', aliases: ['Indian Bank'] },
  { slug: 'idfc-first-bank', aliases: ['IDFC FIRST Bank', 'IDFC First Bank'] },
  { slug: 'yes-bank', aliases: ['Yes Bank'] },
  { slug: 'federal-bank', aliases: ['Federal Bank'] },
  { slug: 'indusind-bank', aliases: ['IndusInd Bank'] },
  { slug: 'bandhan-bank', aliases: ['Bandhan Bank'] },
  { slug: 'uco-bank', aliases: ['UCO Bank'] },
  { slug: 'central-bank-of-india', aliases: ['Central Bank of India', 'Central bank of India'] },
  { slug: 'indian-overseas-bank', aliases: ['Indian Overseas Bank'] },
  { slug: 'bank-of-india', aliases: ['Bank of India'] },
  { slug: 'idbi-bank', aliases: ['IDBI Bank'] },
  { slug: 'bajaj-finserv', aliases: ['Bajaj Housing Finance Limited', 'Bajaj Housing Finance', 'Bajaj Finserv'] },
  { slug: 'tata-capital', aliases: ['Tata Capital Housing Finance', 'Tata Capital'] },
  { slug: 'hdb-financial-services', aliases: ['HDB Financial Services'] },
  { slug: 'l-t-finance', aliases: ['L&T Housing Finance', 'L&T Finance'] },
  { slug: 'lic-housing-finance', aliases: ['LIC Housing Finance'] }
];

const state = {
  rates: new Map(), // slug -> { rate, source, fetchedAt }
  fetchedAt: 0,
  lastOkAt: 0,
  lastError: '',
  promise: null
};

function normalizeName(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function parseRates(html) {
  const text = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');

  const out = new Map();
  for (const item of MAPPINGS) {
    let hit = null;
    for (const alias of item.aliases) {
      const needle = alias.toLowerCase();
      const idx = text.toLowerCase().indexOf(needle);
      if (idx === -1) continue;
      const window = text.slice(idx, idx + 320);
      // Prefer explicit ROI/rate value in the card window.
      let m = window.match(/ROI\s*([0-9]+(?:\.[0-9]+)?)\s*%/i);
      if (!m) m = window.match(/([0-9]+(?:\.[0-9]+)?)\s*%\s*p\.?a/i);
      if (!m) {
        // Fallback: first percentage that looks like an interest rate.
        const all = Array.from(window.matchAll(/([0-9]+(?:\.[0-9]+)?)\s*%/g)).map((x) => Number(x[1]));
        const rateLike = all.find((v) => v >= 5 && v <= 20);
        if (Number.isFinite(rateLike)) m = [null, String(rateLike)];
      }
      if (m) {
        const num = Number(m[1]);
        if (Number.isFinite(num) && num >= 5 && num <= 20) {
          // Format like "7.25% p.a.*" (indicative, sourced)
          const pretty = (String(m[1]).includes('.') ? String(m[1]) : String(m[1]) + '.0').replace(/\.0$/, '') + '% p.a.*';
          hit = { rate: pretty, raw: num, source: 'ambak', alias };
          break;
        }
      }
    }
    if (hit) out.set(item.slug, hit);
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
      const merged = new Map(state.rates);
      for (const [slug, val] of next.entries()) merged.set(slug, Object.assign({}, val, { fetchedAt }));
      state.rates = merged;
      state.fetchedAt = Date.now();
      state.lastOkAt = state.fetchedAt;
      state.lastError = '';
      console.log('[ambak-rates] synced', next.size, 'rates');
      return { ok: true, cached: false, count: next.size };
    } catch (error) {
      state.lastError = error && error.message ? String(error.message) : 'sync_failed';
      console.warn('[ambak-rates] sync failed:', state.lastError);
      return { ok: false, cached: true, count: state.rates.size, error: state.lastError };
    } finally {
      state.promise = null;
    }
  })();
  return state.promise;
}

const NAME_TO_SLUG = {
  'sbi': 'sbi', 'state bank of india': 'sbi',
  'hdfc': 'hdfc-bank', 'hdfc bank': 'hdfc-bank',
  'icici': 'icici-bank', 'icici bank': 'icici-bank',
  'axis': 'axis-bank', 'axis bank': 'axis-bank',
  'kotak': 'kotak-mahindra-bank', 'kotak mahindra bank': 'kotak-mahindra-bank',
  'bob': 'bank-of-baroda', 'bank of baroda': 'bank-of-baroda',
  'canara': 'canara-bank', 'canara bank': 'canara-bank',
  'union bank': 'union-bank-of-india', 'union bank of india': 'union-bank-of-india',
  'pnb': 'punjab-national-bank', 'punjab national bank': 'punjab-national-bank',
  'indian bank': 'indian-bank',
  'idfc first': 'idfc-first-bank', 'idfc first bank': 'idfc-first-bank',
  'yes bank': 'yes-bank',
  'federal bank': 'federal-bank',
  'indusind': 'indusind-bank', 'indusind bank': 'indusind-bank',
  'bandhan': 'bandhan-bank', 'bandhan bank': 'bandhan-bank',
  'uco': 'uco-bank', 'uco bank': 'uco-bank',
  'central bank': 'central-bank-of-india', 'central bank of india': 'central-bank-of-india',
  'iob': 'indian-overseas-bank', 'indian overseas bank': 'indian-overseas-bank',
  'boi': 'bank-of-india', 'bank of india': 'bank-of-india',
  'idbi': 'idbi-bank', 'idbi bank': 'idbi-bank',
  'bajaj': 'bajaj-finserv', 'bajaj finserv': 'bajaj-finserv', 'bajaj housing finance': 'bajaj-finserv',
  'tata capital': 'tata-capital',
  'hdb': 'hdb-financial-services', 'hdb financial services': 'hdb-financial-services',
  'l&t finance': 'l-t-finance', 'l&t housing finance': 'l-t-finance',
  'lic housing': 'lic-housing-finance', 'lic housing finance': 'lic-housing-finance'
};

function resolveSlug(lender) {
  if (!lender || typeof lender !== 'object') return String(lender || '').trim().toLowerCase();
  const direct = String(lender.slug || '').trim().toLowerCase();
  if (direct) return direct;
  const name = normalizeName(lender.name || lender.n || lender.title || '');
  if (!name) return '';
  if (NAME_TO_SLUG[name]) return NAME_TO_SLUG[name];
  // try contains match
  for (const [k, v] of Object.entries(NAME_TO_SLUG)) {
    if (name === k || name.includes(k) || k.includes(name)) return v;
  }
  return name.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function getRate(slugOrLender) {
  const key = typeof slugOrLender === 'object' ? resolveSlug(slugOrLender) : String(slugOrLender || '').trim().toLowerCase();
  if (!key) return null;
  const hit = state.rates.get(key);
  return hit ? hit.rate : null;
}

function applyToLender(lender) {
  if (!lender || typeof lender !== 'object') return lender;
  const slug = resolveSlug(lender);
  const hit = slug ? state.rates.get(slug) : null;
  if (!hit) return Object.assign({}, lender, { rateSource: lender.rateSource || 'static' });
  return Object.assign({}, lender, {
    rate: hit.rate,
    r: hit.rate,
    rateSource: 'ambak',
    rateUpdatedAt: hit.fetchedAt || null
  });
}

function meta() {
  return {
    source: 'ambak',
    sourceUrl: SOURCE_URL,
    fetchedAt: state.lastOkAt ? new Date(state.lastOkAt).toISOString() : null,
    ttlMs: TTL_MS,
    count: state.rates.size,
    lastError: state.lastError || null
  };
}

module.exports = { refresh, getRate, applyToLender, meta, SOURCE_URL, TTL_MS };
