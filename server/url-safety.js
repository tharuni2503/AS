'use strict';

const dns = require('node:dns/promises');
const net = require('node:net');

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  'instance-data',
]);

function isBlockedHostname(hostname) {
  const h = String(hostname || '').trim().toLowerCase().replace(/\.$/, '');
  if (!h) return true;
  if (BLOCKED_HOSTNAMES.has(h)) return true;
  if (h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
  return false;
}

function ipv4ToInt(ip) {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return (((parts[0] << 24) >>> 0) + ((parts[1] << 16) >>> 0) + ((parts[2] << 8) >>> 0) + (parts[3] >>> 0)) >>> 0;
}

function inCidrV4(ip, base, bits) {
  const v = ipv4ToInt(ip);
  const b = ipv4ToInt(base);
  if (v === null || b === null) return false;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (v & mask) === (b & mask);
}

function isPrivateIPv4(ip) {
  return (
    inCidrV4(ip, '0.0.0.0', 8) ||
    inCidrV4(ip, '10.0.0.0', 8) ||
    inCidrV4(ip, '100.64.0.0', 10) ||
    inCidrV4(ip, '127.0.0.0', 8) ||
    inCidrV4(ip, '169.254.0.0', 16) ||
    inCidrV4(ip, '172.16.0.0', 12) ||
    inCidrV4(ip, '192.0.0.0', 24) ||
    inCidrV4(ip, '192.0.2.0', 24) ||
    inCidrV4(ip, '192.31.196.0', 24) ||
    inCidrV4(ip, '192.52.193.0', 24) ||
    inCidrV4(ip, '192.88.99.0', 24) ||
    inCidrV4(ip, '192.168.0.0', 16) ||
    inCidrV4(ip, '198.18.0.0', 15) ||
    inCidrV4(ip, '198.51.100.0', 24) ||
    inCidrV4(ip, '203.0.113.0', 24) ||
    inCidrV4(ip, '224.0.0.0', 4) ||
    inCidrV4(ip, '240.0.0.0', 4) ||
    ip === '255.255.255.255'
  );
}

function normalizeIPv6(ip) {
  return String(ip || '').toLowerCase().split('%')[0];
}

function isPrivateIPv6(ipRaw) {
  const ip = normalizeIPv6(ipRaw);
  if (!ip) return true;
  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('fe80:')) return true; // link-local
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // unique local fc00::/7
  if (ip.startsWith('ff')) return true; // multicast
  // IPv4-mapped ::ffff:x.x.x.x
  const v4Mapped = ip.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (v4Mapped) return isPrivateIPv4(v4Mapped[1]);
  // IPv4-mapped hex ::ffff:7f00:1
  const v4Hex = ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (v4Hex) {
    const hi = parseInt(v4Hex[1], 16);
    const lo = parseInt(v4Hex[2], 16);
    const v4 = [ (hi >> 8) & 255, hi & 255, (lo >> 8) & 255, lo & 255 ].join('.');
    return isPrivateIPv4(v4);
  }
  // 2001:db8::/32 documentation
  if (ip.startsWith('2001:db8')) return true;
  // 100::/64 discard, 64:ff9b::/96 NAT64 well-known prefix (treat cautiously)
  if (ip.startsWith('100:') || ip.startsWith('0100:')) return true;
  return false;
}

function isPrivateIP(ip) {
  // WHATWG URL.hostname keeps brackets around IPv6 literals; strip them
  // before net.isIP so private literals are rejected without a DNS lookup.
  const candidate = String(ip || '').replace(/^\[|\]$/g, '');
  const type = net.isIP(candidate);
  if (type === 4) return isPrivateIPv4(candidate);
  if (type === 6) return isPrivateIPv6(candidate);
  return true;
}

async function assertSafeUrl(input, opts = {}) {
  const raw = String(input || '').trim();
  let u;
  try { u = new URL(raw); } catch { throw Object.assign(new Error('Invalid URL.'), { status: 400 }); }
  if (!['http:', 'https:'].includes(u.protocol)) throw Object.assign(new Error('Only http/https URLs are allowed.'), { status: 400 });
  if (u.username || u.password) throw Object.assign(new Error('URL credentials are not allowed.'), { status: 400 });
  // URL.hostname retains square brackets for IPv6 literals; remove them
  // before IP classification so literals never fall through to DNS lookup.
  const hostname = u.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (isBlockedHostname(hostname)) throw Object.assign(new Error('URL host is not allowed.'), { status: 400 });

  const literalType = net.isIP(hostname);
  let addresses = [];
  if (literalType) {
    addresses = [hostname];
  } else {
    const lookup = opts.lookup || dns.lookup;
    const results = await lookup(hostname, { all: true, verbatim: true });
    addresses = Array.from(new Set((results || []).map((r) => r && r.address).filter(Boolean)));
    if (!addresses.length) throw Object.assign(new Error('Could not resolve URL host.'), { status: 400 });
  }
  for (const addr of addresses) {
    if (isPrivateIP(addr)) throw Object.assign(new Error('URL host is not allowed.'), { status: 400 });
  }
  return { url: u, addresses };
}

async function safeFetchText(urlInput, opts = {}) {
  const maxRedirects = Number.isFinite(opts.maxRedirects) ? opts.maxRedirects : 3;
  const maxBytes = Number.isFinite(opts.maxBytes) ? opts.maxBytes : 300000;
  const timeoutMs = Number.isFinite(opts.timeoutMs) ? opts.timeoutMs : 10000;
  const headers = opts.headers || {};
  let current = String(urlInput || '');
  let response = null;

  for (let i = 0; i <= maxRedirects; i += 1) {
    const checked = await assertSafeUrl(current, opts);
    const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      response = await fetch(checked.url.toString(), {
        signal: ctrl ? ctrl.signal : undefined,
        redirect: 'manual',
        headers,
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get('location');
      if (!loc) throw Object.assign(new Error('Redirect missing location.'), { status: 502 });
      current = new URL(loc, checked.url).toString();
      continue;
    }
    if (!response.ok) throw Object.assign(new Error('Could not fetch URL (' + response.status + ').'), { status: 502 });
    const text = await response.text();
    if (text.length > maxBytes) return text.slice(0, maxBytes);
    return text;
  }
  throw Object.assign(new Error('Too many redirects.'), { status: 400 });
}

module.exports = {
  assertSafeUrl,
  isBlockedHostname,
  isPrivateIP,
  safeFetchText,
};
