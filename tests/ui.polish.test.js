'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const PAGES = [
  'index.html', 'loans.html', 'guides.html', 'about.html', 'contact.html',
  'privacy-policy.html', 'terms-of-use.html', '404.html',
  'emi-calculator.html', 'balance-transfer-calculator.html',
  'tenure-calculator.html', 'prepayment-calculator.html',
  'buy-vs-rent-calculator.html', 'home-loan-tax-saving-calculator.html',
];

const polish = read('assets/css/ui-polish.css');
const admin = read('site/public/admin.html');
const adminCss = read('site/public/assets/css/admin.css');
const adminJs = read('site/public/assets/js/admin.js');

test('every public page loads the polish layer before the motion layer', () => {
  for (const page of PAGES) {
    const html = read(page);
    const polishAt = html.indexOf('assets/css/ui-polish.css?v=20261128b');
    const motionAt = html.indexOf('assets/css/scroll-polish.css?v=20261127g');
    assert.ok(polishAt > -1, page + ' loads the UI polish layer');
    assert.ok(motionAt > polishAt, page + ' keeps the motion layer last');
    assert.match(html, /assets\/css\/styles\.css\?v=/, page + ' keeps its core stylesheet');
    assert.match(html, /assets\/css\/pro-light\.css\?v=/, page + ' keeps its theme stylesheet');
  }

  const home = read('index.html');
  assert.match(home, /assets\/css\/styles\.css\?v=20261125b/, 'homepage keeps the locked core cache key');
  assert.match(home, /assets\/css\/pro-light\.css\?v=20261125b/, 'homepage keeps the locked theme cache key');
  assert.doesNotMatch(admin, /ui-polish/, 'public polish layer stays off the admin app');
});

test('public polish improves focus, touch, form clarity and reading rhythm', () => {
  assert.ok(polish.includes(':focus-visible'), 'keyboard focus is visible');
  assert.ok(polish.includes('outline: 3px solid var(--gold-deep)'), 'focus ring uses the gold accent');
  assert.ok(polish.includes('@media (pointer: coarse)'), 'touch devices get dedicated rules');
  assert.ok(polish.includes('min-height: 44px'), 'primary controls stay thumb-friendly');
  assert.ok(polish.includes('.field input:focus'), 'form focus state is defined');
  assert.ok(polish.includes('box-shadow: var(--ui-focus)'), 'focus halo is tokenised');
  assert.ok(polish.includes('.field.has-error'), 'invalid fields are visible');
  assert.ok(polish.includes('.field-error'), 'field errors are styled');
  assert.ok(polish.includes('.75rem'), 'small supporting copy stays at least 12px');
  assert.ok(polish.includes('padding-block: 48px'), 'mobile section rhythm is explicit');
  assert.ok(polish.includes('.btn:active'), 'buttons acknowledge presses without layout shift');
  assert.ok(polish.includes('html.sp-ready .sp-reveal:not(.sp-in)'), 'reveal targets are selected');
  assert.ok(polish.includes('transition: none;'), 'below-fold reveals do not fade out after first paint');
  assert.ok(polish.includes('html.sp-ready .sp-reveal.sp-heading.sp-in'), 'revealed headings are selected');
});

test('admin polish keeps labels readable and mobile actions ergonomic', () => {
  assert.match(admin, /assets\/css\/admin\.css\?v=20261127g/, 'admin stylesheet cache key changed with the polish');
  assert.ok(adminCss.includes('.drawer-head p, .modal-head p { margin-top: 2px; color: var(--muted); font-size: .75rem; }'), 'drawer and modal labels reach 12px');
  assert.ok(adminCss.includes('.login-foot { margin-top: 18px; text-align: center; font-size: .75rem; color: var(--muted); }'), 'signed-out help link reaches 12px');
  assert.ok(adminCss.includes('focus-visible'), 'admin keyboard focus is visible');
  assert.ok(adminCss.includes('@media (pointer: coarse)'), 'admin touch targets are guarded');
  assert.ok(adminCss.includes('grid-template-columns: repeat(auto-fit, minmax(138px, 1fr))'), 'mobile page actions wrap predictably');
  assert.ok(adminCss.includes('.table-empty'), 'empty states are styled');
  assert.ok(adminCss.includes('prefers-reduced-motion'), 'reduced motion support is retained');
  assert.ok(adminCss.includes('--green: #0f6f52'), 'green badges meet contrast on soft backgrounds');
  assert.ok(adminCss.includes('--amber: #8a5d00'), 'amber badges meet contrast on soft backgrounds');
  assert.ok(adminCss.includes('--muted-strong: #5f6b7d'), 'muted badges meet contrast on soft backgrounds');
  assert.match(admin, /assets\/js\/admin\.js\?v=20261127f/, 'admin script cache key changed with the a11y fix');
  assert.ok(adminJs.includes('function labelScrollRegions()'), 'admin scrollable regions are labelled');
  assert.ok(adminJs.includes("setAttribute('aria-label', 'Scrollable table')"), 'scrollable tables are named for keyboard users');
  assert.ok(adminJs.includes('aria-label="Show \' + esc(p.name || p.id) + \' on the website"'), 'product visibility switches are named');
});
