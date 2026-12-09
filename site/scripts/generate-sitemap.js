import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_SITE_URL } from '../public/assets/js/site-config.js';
import { PRODUCTS, LENDERS, GUIDES } from '../public/assets/js/content.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const base = new URL(PUBLIC_SITE_URL);
if (base.protocol !== 'https:') {
  throw new Error('PUBLIC_SITE_URL must use HTTPS for the production sitemap.');
}
const origin = base.origin;

// Keep the category pages and every published detail URL in one canonical sitemap.
// Query URLs are intentional: the server renders unique metadata for each valid slug.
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
const detailUrls = [
  ...PRODUCTS.map((item) => `loan-detail.html?product=${encodeURIComponent(item.slug)}`),
  ...LENDERS.map((item) => `lender-detail.html?lender=${encodeURIComponent(item.slug)}`),
  ...GUIDES.map((item) => `guide.html?guide=${encodeURIComponent(item.slug)}`),
  ...['emi', 'affordability', 'down-payment', 'balance-transfer', 'prepayment', 'tenure', 'buy-vs-rent', 'home-loan-tax-saving']
    .map((tool) => `calculator.html?tool=${encodeURIComponent(tool)}`)
];

const escapeXml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const allUrls = [...pages.map((page) => `${origin}/${page}`), ...detailUrls.map((page) => `${origin}/${page}`)];
if (new Set(allUrls).size !== allUrls.length) {
  throw new Error('Duplicate canonical URLs found while generating sitemap.');
}
const urls = allUrls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`).join('\\n');
const xml = `<?xml version="1.0" encoding="UTF-8"?>\\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\\n${urls}\\n</urlset>\\n`;
const robots = `User-agent: *\\nAllow: /\\n\\nSitemap: ${origin}/sitemap.xml\\n`;

fs.writeFileSync(path.join(dir, '..', 'public', 'sitemap.xml'), xml, 'utf8');
fs.writeFileSync(path.join(dir, '..', 'public', 'robots.txt'), robots, 'utf8');
console.log(`Wrote sitemap.xml with ${allUrls.length} canonical public URLs and robots.txt for ${origin}`);
