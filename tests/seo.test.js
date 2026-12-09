'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'site', 'public');
const sitemap = fs.readFileSync(path.join(publicDir, 'sitemap.xml'), 'utf8');
const robots = fs.readFileSync(path.join(publicDir, 'robots.txt'), 'utf8');
const server = fs.readFileSync(path.join(root, 'server', 'index.js'), 'utf8');

function sitemapUrls(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
}

test('sitemap is a valid sitemap document with canonical public pages only', () => {
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(sitemap, /<\/urlset>\s*$/);
  const urls = sitemapUrls(sitemap);
  assert.ok(urls.length >= 8, 'expected the main public pages in the sitemap');
  assert.equal(new Set(urls).size, urls.length, 'sitemap URLs must be unique');
  for (const url of urls) {
    assert.ok(url.startsWith('https://as-1ysm.onrender.com/'), `unexpected sitemap host: ${url}`);
    assert.doesNotMatch(url, /[?#]/, `query and fragment URLs should not be listed: ${url}`);
    assert.doesNotMatch(url, /(?:admin|exploded|404)\.html/i, `non-indexable page in sitemap: ${url}`);
  }
  for (const page of ['index.html', 'loans.html', 'lenders.html', 'calculators.html', 'guides.html', 'about.html', 'contact.html']) {
    assert.ok(urls.includes(`https://as-1ysm.onrender.com/${page}`), `missing public page: ${page}`);
  }
});

test('robots.txt allows public crawling and advertises the sitemap', () => {
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Allow: \/);
  assert.match(robots, /Disallow: \/admin\.html/);
  assert.match(robots, /Sitemap: https:\/\/as-1ysm\.onrender\.com\/sitemap\.xml/);
  assert.doesNotMatch(robots, /Disallow: \/\s*(?:\r?\n|$)/);
});

test('generic client-rendered detail templates are excluded until unique SEO metadata exists', () => {
  assert.match(server, /isGenericDetailTemplate/);
  assert.match(server, /X-Robots-Tag', 'noindex, follow'/);
  assert.match(server, /X-Robots-Tag', 'noindex, nofollow'/);
});

test('homepage and lender directory have useful, non-misleading descriptions', () => {
  const home = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  const lenders = fs.readFileSync(path.join(publicDir, 'lenders.html'), 'utf8');
  const description = (html) => html.match(/<meta name="description" content="([^"]+)"\s*\/>/i)?.[1] || '';
  assert.ok(description(home).length >= 100 && description(home).length <= 180);
  assert.ok(description(lenders).length >= 100 && description(lenders).length <= 180);
  assert.match(description(lenders), /37\+ published lender profiles/i);
  assert.doesNotMatch(description(home) + description(lenders), /100\+ lending partners/i);
});
