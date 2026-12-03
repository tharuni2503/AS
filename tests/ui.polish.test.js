'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const PAGES=['site/public/index.html','site/public/loans.html','site/public/contact.html','site/public/about.html'];
test('key public pages include core styles and scripts',()=>{
  for(const page of PAGES){
    const html=read(page);
    assert.match(html,/assets\/css\/core\.css/, page+' has core.css');
    assert.match(html,/assets\/js\/site\.js/, page+' has site.js');
  }
});
test('admin page includes admin css and js',()=>{
  const html=read('site/public/admin.html');
  assert.match(html,/assets\/css\/admin\.css/, 'admin.css present');
  assert.match(html,/assets\/js\/admin\.js/, 'admin.js present');
});
