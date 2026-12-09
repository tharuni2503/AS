import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_SITE_URL } from '../public/assets/js/site-config.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const base = new URL(PUBLIC_SITE_URL);
if (base.protocol !== 'https:') {
  throw new Error('PUBLIC_SITE_URL must use HTTPS for the production sitemap.');
}
const origin = base.origin;

// Only stable public pages with their own useful content and canonical URLs.
// Client-rendered detail templates are excluded until they emit unique metadata.
const pages = [
  'index.html',
  'loans.html',
  'lenders.html',
  'calculators.html',
  'guides.html',
  'about.html',
  'contact.html',
  'privacy-policy.html',
  'terms-of-use.html'
];

const escapeXml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const urls = pages.map((page) => `  <url><loc>${escapeXml(`${origin}/${page}`)}</loc></url>`).join('\n');
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
const robots = `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /exploded.html\n\nSitemap: ${origin}/sitemap.xml\n`;

fs.writeFileSync(path.join(dir, '..', 'public', 'sitemap.xml'), xml, 'utf8');
fs.writeFileSync(path.join(dir, '..', 'public', 'robots.txt'), robots, 'utf8');
console.log(`Wrote sitemap.xml with ${pages.length} canonical public URLs and robots.txt for ${origin}`);
