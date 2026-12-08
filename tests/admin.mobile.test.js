'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const html = read('site/public/admin.html');
const js = read('site/public/assets/js/admin.js');
const css = read('site/public/assets/css/admin.css');

function ruleBody(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp('(?:^|\\n)\\s*' + escaped + '\\s*\\{([^}]*)\\}'));
  return match ? match[1] : '';
}

test('mobile sidebar stacks its sections instead of overlapping them', () => {
  const nav = ruleBody('.sidebar-nav');
  const card = ruleBody('.sidebar-card');
  const user = ruleBody('.sidebar-user');
  assert.ok(nav, 'sidebar navigation is styled');
  assert.ok(/flex:\s*none/.test(nav), 'navigation keeps its full content height');
  assert.ok(!/flex:\s*1/.test(nav), 'navigation no longer shrinks behind the card');
  assert.ok(!/min-height:\s*0/.test(nav), 'navigation no longer collapses on short screens');
  assert.ok(/flex:\s*none/.test(card), 'sync card keeps its own height');
  assert.ok(/margin-top:\s*auto/.test(card), 'sync card still pins to the bottom when space is available');
  assert.ok(/flex:\s*none/.test(user), 'account strip keeps its own height');

  const mobile = css.match(/@media \(max-width: 480px\) \{[\s\S]*?\n\}/);
  assert.ok(mobile, 'phone-width rules exist');
  assert.ok(/\.sidebar-brand \{[^}]*min-height:\s*66px/.test(mobile[0]), 'brand row tightens on phones');
  assert.ok(/\.sidebar-nav \{[^}]*padding:\s*8px 8px 12px/.test(mobile[0]), 'navigation padding tightens on phones');
  assert.ok(/\.sidebar-link \{[^}]*min-height:\s*46px/.test(mobile[0]), 'links stay tappable on phones');
  assert.ok(/\.sidebar-card \{[^}]*padding:\s*12px/.test(mobile[0]), 'sync card tightens on phones');
  assert.ok(/\.sidebar-user \{[^}]*padding:\s*10px/.test(mobile[0]), 'account strip tightens on phones');
});

test('dashboard support copy stays readable on small screens', () => {
  const cardIntro = ruleBody('.card-head p');
  assert.ok(cardIntro, 'card descriptions are styled');
  const size = /font-size:\s*([\d.]+)rem/.exec(cardIntro);
  assert.ok(size, 'card descriptions use a rem font size');
  assert.ok(parseFloat(size[1]) * 16 >= 12, 'card descriptions stay at or above 12px');
});

test('follow-up shortcuts survive the sidebar simplification', () => {
  assert.ok((html.match(/data-view-link="followups"/g) || []).length >= 1, 'dashboard shortcut still reaches follow-ups');
  assert.ok(js.includes("followups: 'Follow-ups'"), 'the follow-ups view title remains for deep links');
  assert.ok(js.includes("else if (view === 'followups') loadFollowups();"), 'the follow-ups view still renders when linked directly');
  assert.ok(!html.includes('id="nav-followup-count"'), 'the removed sidebar badge is gone');
});
