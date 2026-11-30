import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRODUCTS, GUIDES, LENDERS } from '../public/assets/js/content.js';
import { PUBLIC_SITE_URL } from '../public/assets/js/site-config.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const base = (process.env.PUBLIC_SITE_URL || PUBLIC_SITE_URL).replace(/\/$/, '');
const pages = [
  ['index.html', 'daily', '1.0'],
  ['loans.html', 'weekly', '0.9'],
  ['lenders.html', 'weekly', '0.8'],
  ['calculators.html', 'weekly', '0.8'],
  ['guides.html', 'weekly', '0.8'],
  ['about.html', 'monthly', '0.7'],
  ['exploded.html', 'monthly', '0.6'],
  ['contact.html', 'monthly', '0.7'],
  ['privacy-policy.html', 'yearly', '0.4'],
  ['terms-of-use.html', 'yearly', '0.4']
];
const tools = ['emi', 'affordability', 'down-payment', 'balance-transfer'];
const urls = [
  ...pages.map(([file, freq, priority]) => [file, freq, priority]),
  ...PRODUCTS.map((p) => [`loan-detail.html?product=${p.slug}`, 'weekly', '0.7']),
  ...tools.map((tool) => [`calculator.html?tool=${tool}`, 'weekly', '0.7']),
  ...GUIDES.map((g) => [`guide.html?guide=${g.slug}`, 'monthly', '0.6']),
  ...LENDERS.map((l) => [`lender-detail.html?lender=${l.slug}`, 'weekly', '0.6'])
];

// Use lastmod only when supplied by the deployment pipeline; avoid invented dates.
const lastmod = process.env.SITE_LASTMOD;
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([file, freq, priority]) => `  <url>\n    <loc>${base}/${file.replace(/&/g, '&amp;')}</loc>\n    ${lastmod ? `<lastmod>${lastmod}</lastmod>\n    ` : ''}<changefreq>${freq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`).join('\n')}\n</urlset>\n`;
const robots = `User-agent: *\nAllow: /\nDisallow: /admin.html\n\nSitemap: ${base}/sitemap.xml\n`;
fs.writeFileSync(path.join(dir, '..', 'public', 'sitemap.xml'), xml, 'utf8');
fs.writeFileSync(path.join(dir, '..', 'public', 'robots.txt'), robots, 'utf8');
console.log(`Wrote sitemap.xml with ${urls.length} URLs and robots.txt for ${base}`);
