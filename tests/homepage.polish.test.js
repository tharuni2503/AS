'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(ROOT,'site/public/index.html'),'utf8');
test('homepage has canonical, core assets, and primary CTA',()=>{
  assert.ok(html.includes('href="https://as-1ysm.onrender.com/index.html"'));
  assert.match(html,/assets\/css\/core\.css/);
  assert.match(html,/assets\/js\/site\.js/);
  assert.match(html,/Apply|Get Started|Contact/i);
});
