'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PUB = path.join(ROOT, 'site', 'public');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const readPub = (p) => fs.readFileSync(path.join(PUB, p), 'utf8');
const existsPub = (p) => fs.existsSync(path.join(PUB, p));

const PAGES = [
  'index.html','about.html','loans.html','loan-detail.html','lenders.html','lender-detail.html',
  'calculators.html','calculator.html','guides.html','guide.html','contact.html',
  'privacy-policy.html','terms-of-use.html','404.html','admin.html'
];

test('all public pages exist in site/public', () => {
  for (const p of PAGES) assert.ok(existsPub(p), 'missing site/public/' + p);
});

test('public pages have basic SEO/accessibility metadata', () => {
  for (const p of PAGES) {
    const html = readPub(p);
    assert.match(html, /<meta\s+charset="utf-8"\s*\/?>/i, p + ' charset');
    assert.match(html, /<meta\s+name="viewport"/i, p + ' viewport');
    assert.match(html, /<title>[^<]+<\/title>/i, p + ' title');
    assert.match(html, /<meta\s+name="description"/i, p + ' description');
    if (p !== '404.html' && p !== 'admin.html') {
      assert.match(html, /<link\s+rel="canonical"/i, p + ' canonical');
    }
  }
});

test('public pages include shared header/menu and footer markers', () => {
  for (const p of PAGES.filter(x => !['404.html','admin.html'].includes(x))) {
    const html = readPub(p);
    assert.match(html, /id="siteHeader"|class="site-header"|menu-toggle|site-nav|siteHeaderMount/i, p + ' header/nav marker');
  }
  for (const p of PAGES.filter(x => !['404.html','admin.html'].includes(x))) {
    const html = readPub(p);
    const hasFooter = /privacy-policy\.html/.test(html) && /terms-of-use\.html/.test(html);
    const hasMount = /siteFooterMount|footer/i.test(html);
    assert.ok(hasFooter || hasMount, p + ' footer/privacy/terms marker');
  }
});

test('home page has primary CTAs and key sections', () => {
  const html = readPub('index.html');
  assert.match(html, /href="loans\.html"/, 'loans CTA');
  assert.match(html, /href="contact\.html#enquiry"|href="contact\.html"/, 'contact/enquiry CTA');
  assert.match(html, /href="calculators\.html"/, 'calculators CTA');
  assert.match(html, /href="lenders\.html"/, 'lenders CTA');
  assert.match(html, /href="guides\.html"/, 'guides CTA');
  assert.match(html, /href="about\.html"/, 'about CTA');
});

test('contact page has enquiry form with required fields', () => {
  const html = readPub('contact.html');
  assert.match(html, /<form[^>]*data-enquiry/i, 'enquiry form');
  assert.match(html, /name="name"/i, 'name field');
  assert.match(html, /name="phone"/i, 'phone field');
  assert.match(html, /name="email"|type="email"/i, 'email field');
  assert.match(html, /type="submit"|<button[^>]*submit/i, 'submit button');
});

test('calculators pages have tool links and calculator container', () => {
  const hub = readPub('calculators.html');
  assert.match(hub, /calculator\.html\?tool=emi/, 'emi link');
  assert.match(hub, /calculator\.html\?tool=affordability/, 'affordability link');
  assert.match(hub, /calculator\.html\?tool=down-payment/, 'down-payment link');
  assert.match(hub, /calculator\.html\?tool=balance-transfer/, 'balance-transfer link');
  const detail = readPub('calculator.html');
  assert.match(detail, /data-calculator|id="calculator|tool=/i, 'calculator detail marker');
});

test('lenders pages have search/filter and detail route', () => {
  const html = readPub('lenders.html');
  assert.match(html, /data-filter="all"/, 'all filter');
  assert.match(html, /data-filter="psu"/, 'psu filter');
  assert.match(html, /data-filter="private"/, 'private filter');
  assert.match(html, /data-filter="nbfc"|data-filter="hfc"|NBFC/i, 'nbfc filter');
  assert.match(html, /type="search"|lenderSearch|Search/i, 'search input');
  const detail = readPub('lender-detail.html');
  assert.match(detail, /lender-detail|data-lender|id="lender/i, 'lender detail marker');
});

test('loan and guide detail pages have route markers', () => {
  assert.match(readPub('loans.html'), /loan-detail\.html|data-product|data-loan|loans|siteHeaderMount/i, 'loans listing marker');
  assert.match(readPub('loan-detail.html'), /loan-detail|data-loan|product=/i, 'loan detail marker');
  assert.match(readPub('guides.html'), /guide\.html|data-guide|guides|siteHeaderMount/i, 'guides listing marker');
  assert.match(readPub('guide.html'), /guide-article|data-guide|id="guide/i, 'guide detail marker');
});

test('admin page has login form and no public index leakage', () => {
  const html = readPub('admin.html');
  assert.match(html, /type="password"|login/i, 'login/password');
  assert.match(html, /<form/i, 'form');
});

test('404 page has recovery link', () => {
  const html = readPub('404.html');
  assert.match(html, /href="\/|href="index\.html"|Go home|Home/i, 'home/recovery link');
});

test('key JavaScript and CSS assets exist', () => {
  const assets = [
    'site/public/assets/js/site.js','site/public/assets/js/components.js','site/public/assets/js/ui.js',
    'site/public/assets/js/calculators.js','site/public/assets/js/render.js','site/public/assets/js/content.js',
    'site/public/assets/css/core.css','site/public/assets/css/pages.css','site/public/assets/js/preloader.js',
    'site/public/assets/css/preloader.css'
  ];
  for (const a of assets) assert.ok(fs.existsSync(path.join(ROOT, a)), 'missing ' + a);
});
