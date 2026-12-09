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
  return xml.split('<loc>').slice(1).map((part) => part.split('</loc>')[0]);
}

function metaDescription(html) {
  const marker = '<meta name="description" content="';
  return (html.split(marker)[1] || '').split('"')[0];
}

test('sitemap contains only unique canonical public pages', () => {
  assert.ok(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
  assert.ok(sitemap.includes('</urlset>'));
  const urls = sitemapUrls(sitemap);
  assert.ok(urls.length >= 8, 'expected the main public pages in the sitemap');
  assert.equal(new Set(urls).size, urls.length, 'sitemap URLs must be unique');
  for (const url of urls) {
    assert.ok(url.startsWith('https://as-1ysm.onrender.com/'), 'unexpected sitemap host: ' + url);
    assert.equal(url.includes('?'), false, 'query URLs should not be listed: ' + url);
    assert.equal(url.includes('#'), false, 'fragment URLs should not be listed: ' + url);
    for (const blocked of ['admin.html', 'exploded.html', '404.html']) {
      assert.equal(url.includes(blocked), false, 'non-indexable page in sitemap: ' + url);
    }
  }
  for (const page of ['index.html', 'loans.html', 'lenders.html', 'calculators.html', 'guides.html', 'about.html', 'contact.html']) {
    assert.ok(urls.includes('https://as-1ysm.onrender.com/' + page), 'missing public page: ' + page);
  }
});

test('robots.txt allows public crawling and advertises the sitemap', () => {
  assert.ok(robots.includes('User-agent: *'));
  assert.ok(robots.includes('Allow: /'));
  assert.equal(robots.includes('Disallow: /admin.html'), false, 'allow crawlers to read the admin noindex response header');
  assert.ok(robots.includes('Sitemap: https://as-1ysm.onrender.com/sitemap.xml'));
  assert.equal(robots.includes('Disallow: /\n'), false, 'the whole site must not be blocked');
});

test('generic client-rendered detail templates are excluded until unique SEO metadata exists', () => {
  assert.ok(server.includes('isGenericDetailTemplate'));
  assert.ok(server.includes("noindex, follow"));
  assert.ok(server.includes("noindex, nofollow"));
});

test('homepage and lender directory have useful, non-misleading descriptions', () => {
  const home = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  const lenders = fs.readFileSync(path.join(publicDir, 'lenders.html'), 'utf8');
  const homeDescription = metaDescription(home);
  const lenderDescription = metaDescription(lenders);
  assert.ok(homeDescription.length >= 100 && homeDescription.length <= 180);
  assert.ok(lenderDescription.length >= 100 && lenderDescription.length <= 180);
  assert.ok(lenderDescription.includes('37+ published lender profiles'));
  assert.equal((homeDescription + lenderDescription).includes('100+ lending partners'), false);
});
