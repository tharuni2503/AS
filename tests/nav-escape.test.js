'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const ui = fs.readFileSync(path.join(ROOT, 'site/public/assets/js/ui.js'), 'utf8');

function navMenusSource() {
  const start = ui.indexOf('function initNavMenus()');
  assert.notEqual(start, -1, 'initNavMenus exists in ui.js');
  const end = ui.indexOf('function initShowMore', start);
  assert.notEqual(end, -1, 'initNavMenus is followed by another function');
  return ui.slice(start, end);
}

test('Escape closes an open navigation dropdown and returns focus to its trigger', () => {
  const src = navMenusSource();
  const handler = src.match(/document\.addEventListener\('keydown', \(event\) => \{[\s\S]*?\}, \{ signal \}\);/);
  assert.ok(handler, 'a document-level keydown handler is registered inside initNavMenus');
  const body = handler[0];
  assert.ok(/event\.key !== 'Escape'/.test(body), 'the handler only reacts to Escape');
  assert.ok(/is-open/.test(body), 'the handler looks for a group that is actually open');
  assert.ok(/if \(!open\) return;/.test(body), 'Escape does nothing when no dropdown is open');
  assert.ok(/apply\(open, false\);/.test(body), 'the open group is closed (aria-expanded=false and panel hidden via apply)');
  assert.ok(/control\(open\)\?\.focus\(\);/.test(body), 'keyboard focus returns to the dropdown trigger');
});

test('Escape handling does not hijack focus for closed groups', () => {
  const src = navMenusSource();
  // No per-group Escape handler should remain that focuses the trigger unconditionally.
  assert.ok(!/keydown'[\s\S]{0,200}?button\?\.focus\(\)/.test(src), 'no per-group Escape handler that steals focus when closed');
});

test('click-to-open, click-to-close and outside-click behaviour are preserved', () => {
  const src = navMenusSource();
  assert.ok(/button\?\.addEventListener\('click'/.test(src), 'toggle click handler still present');
  assert.ok(/const open = button\.getAttribute\('aria-expanded'\) !== 'true';/.test(src), 'click toggles from the current state');
  assert.ok(/closeOthers\(group\);/.test(src), 'opening one group closes the others');
  assert.ok(/document\.addEventListener\('click'/.test(src), 'outside-click handler still registered');
  assert.ok(/if \(!group\.contains\(event\.target\)\) apply\(group, false\);/.test(src), 'outside click closes open groups');
});
