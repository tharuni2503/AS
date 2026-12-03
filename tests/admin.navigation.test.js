'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const html=read('site/public/admin.html');

test('admin sidebar has key navigation items',()=>{
  const nav=html.match(/<nav class="sidebar-nav"[\s\S]*?<\/nav>/);
  assert.ok(nav);
  for(const v of ['overview','leads','followups','notifications','analytics','content','partners','products','audit','settings']){
    assert.ok(nav[0].includes('data-view="'+v+'"'), 'missing '+v);
  }
});

test('admin has enquiries and follow-up views',()=>{
  assert.ok(html.includes('id="view-leads"'));
  assert.ok(html.includes('id="view-followups"'));
  assert.ok(html.includes('id="leads-followup-filter"'));
});
