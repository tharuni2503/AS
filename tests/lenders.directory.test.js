'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');

test('lenders page and home reference lending partners', () => {
  const home=read('site/public/index.html');
  const lenders=read('site/public/lenders.html');
  assert.match(home,/lending partners/i);
  assert.match(lenders,/lender|partner/i);
});

test('admin has lender management UI', () => {
  const html=read('site/public/admin.html');
  assert.match(html,/id="view-partners"/);
  assert.match(html,/Bank &amp; NBFC partners|Lender/i);
});

test('lender directory resets stale search only on first init', () => {
  const ui = read('site/public/assets/js/ui.js');
  assert.match(ui, /const directoryInitialized = new WeakSet\(\);/);
  assert.match(ui, /if \(search && !directoryInitialized\.has\(root\)\) search\.value = '';/);
  assert.match(ui, /directoryInitialized\.add\(root\);/);
});
