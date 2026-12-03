'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.join(__dirname,'..');
test('public pages include core assets',()=>{
  for(const p of ['site/public/index.html','site/public/loans.html','site/public/contact.html']){
    const html=fs.readFileSync(path.join(ROOT,p),'utf8');
    assert.match(html,/assets\/css\/core\.css/);
  }
});
