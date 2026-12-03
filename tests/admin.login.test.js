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
const sync = read('site/public/assets/js/admin-sync.js');

function ruleBody(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp('(?:^|\\n)\\s*' + escaped + '\\s*\\{([^}]*)\\}'));
  return match ? match[1] : '';
}

test('admin sign-in exposes an accessible password visibility toggle', () => {
  assert.ok(html.includes('class="login-input has-password-toggle"'), 'password field opts into the toggle layout');
  assert.ok(html.includes('id="login-password-toggle"'), 'toggle has a stable id');
  assert.ok(/id="login-password-toggle"[^>]*type="button"|type="button"[^>]*id="login-password-toggle"/.test(html), 'toggle is a plain button and cannot submit the form');
  assert.ok(html.includes('aria-label="Show password"'), 'toggle starts with a descriptive label');
  assert.ok(html.includes('aria-pressed="false"'), 'toggle starts in the hidden state');
  assert.ok(html.includes('aria-controls="login-password"'), 'toggle points at the password field');
  assert.ok(html.includes('title="Show password"'), 'toggle has a native hover hint');
  const wrapper = html.match(/<div class="login-input has-password-toggle">[\s\S]*?<\/div>/);
  assert.ok(wrapper, 'password wrapper exists');
  assert.ok(wrapper[0].includes('<use href="#i-eye">'), 'toggle uses the existing eye icon');
  assert.ok(wrapper[0].indexOf('id="login-password"') < wrapper[0].indexOf('id="login-password-toggle"'), 'toggle follows the input');
});

test('password toggle styling fits the existing login box', () => {
  const toggle = ruleBody('.password-toggle');
  assert.ok(toggle, 'toggle rule exists');
  assert.ok(/width:\s*44px/.test(toggle) && /height:\s*44px/.test(toggle), 'toggle is a 44px touch target');
  assert.ok(/background:\s*transparent/.test(toggle), 'toggle does not compete with the primary action');
  assert.ok(ruleBody('.login-input.has-password-toggle input').includes('padding-right'), 'input reserves space for the toggle');
  assert.ok(ruleBody('.password-toggle[aria-pressed=\'true\']'), 'visible state is visually distinct');
  assert.ok(ruleBody('.login-input > .icon'), 'leading field icon is scoped away from the toggle icon');
  assert.ok(ruleBody('.login-box .pill').includes('#8A6829'), 'pill text keeps WCAG AA contrast on the gold tint');
  assert.ok(css.includes('.login-field input::-ms-reveal'), 'native reveal control is hidden to avoid duplicate toggles');
});

test('password visibility is reversible and resets at safe state changes', () => {
  assert.ok(js.includes('function setPasswordVisibility(input, visible)'), 'shared visibility helper exists');
  assert.ok(js.includes("input.setAttribute('type', visible ? 'text' : 'password');"), 'helper swaps the real input type');
  assert.ok(js.includes("toggle.setAttribute('aria-pressed', String(visible));"), 'pressed state follows visibility');
  assert.ok(js.includes("toggle.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');"), 'accessible label follows visibility');
  assert.ok(js.includes("passwordToggle.addEventListener('click', () => {"), 'toggle is wired to a click handler');
  assert.ok(js.includes("passwordInput.getAttribute('type') !== 'text'"), 'click computes the next state from the input');
  assert.ok(js.includes('resetLoginPasswordVisibility();'), 'reset helper is available');

  const submit = js.match(/\$\('#login-form'\)\.addEventListener\('submit', \(e\) => \{[\s\S]*?\n    \}\);/);
  assert.ok(submit, 'login submit handler exists');
  assert.ok(submit[0].indexOf('const pass =') < submit[0].indexOf('resetLoginPasswordVisibility();'), 'password is read before it is hidden again');

  const panel = js.match(/function showLoginPanel\(which\) \{[\s\S]*?\n  \}/);
  assert.ok(panel, 'panel switch helper exists');
  assert.ok(panel[0].includes('resetLoginPasswordVisibility();'), 'leaving or returning to sign-in restores the hidden state');

  const enter = js.match(/function enterApp\(user, remember\) \{[\s\S]*?\n  \}/);
  assert.ok(enter, 'session entry helper exists');
  assert.ok(enter[0].includes('resetLoginPasswordVisibility();'), 'successful sign-in never leaves the password visible behind the app');
});

test('signed-out loads use a non-secret hint instead of probing the session endpoint', () => {
  assert.ok(js.includes("const SESSION_HINT = 'as_admin_hint';"), 'hint has a stable cookie name');
  assert.ok(js.includes('const SESSION_HINT_MAX_AGE = 8 * 60 * 60;'), 'hint lifetime matches the server session lifetime');
  assert.ok(js.includes('function hasSessionHint()'), 'hint reader exists');
  assert.ok(js.includes("new RegExp('(?:^|;\\\\s*)' + SESSION_HINT + '=1(?:;|$)').test(document.cookie || '')"), 'reader checks cookies without trusting local storage');
  assert.ok(js.includes('function setSessionHint()'), 'hint writer exists');
  assert.ok(js.includes("SESSION_HINT + '=1; Path=/; Max-Age='"), 'writer stores only a boolean marker');
  assert.ok(js.includes('function clearSessionHint()'), 'hint clearer exists');
  assert.ok(js.includes('SESSION_HINT + \'=; Path=/; Max-Age=0;'), 'clearer expires the marker');
  assert.equal((js.match(/location\.protocol === 'https:' \? '; Secure' : ''/g) || []).length, 2, 'both writers keep the marker secure on HTTPS');
  assert.ok(sync.includes('function hasSessionHint()'), 'sync bridge reads the same hint');
  assert.ok(sync.includes('as_admin_hint=1'), 'sync bridge checks the shared marker');
  assert.ok(sync.includes('if (!hasSessionHint()) return;'), 'signed-out loads skip the sync bridge session probe');
  assert.match(js, /window\.addEventListener\('resize', debounce\(\(\) => \{\s*if \(!currentUser\) return;/, 'viewport changes cannot fetch admin data while signed out');
  assert.match(js, /renderOverviewLeads\(\);\s*if \(!api \|\| !currentUser\) return;/, 'overview analytics stay signed-in only');

  const restore = js.match(/async function restoreSession\(\) \{[\s\S]*?\n  \}/);
  assert.ok(restore, 'session restore helper exists');
  assert.ok(restore[0].includes("if (!hasSessionHint()) { showLogin(); return; }"), 'signed-out browsers show login without a session request');
  assert.ok(restore[0].includes('clearSessionHint();'), 'stale or rejected hints are cleared before sign-in');
  assert.ok(restore[0].includes('if (!available) { showLogin(); return; }'), 'backend outages keep the hint so a later load can retry');

  const enter = js.match(/function enterApp\(user, remember\) \{[\s\S]*?\n  \}/);
  assert.ok(enter, 'session entry helper exists');
  assert.ok(enter[0].indexOf('currentUser = user || null;') < enter[0].indexOf('setSessionHint();'), 'successful sign-in records the hint');

  const logout = js.match(/function logout\(\) \{[\s\S]*?\n  \}/);
  assert.ok(logout, 'logout helper exists');
  assert.ok(logout[0].includes('clearSessionHint();'), 'sign-out removes the hint');

  const wrapper = js.match(/api\.request = function \(path, options\) \{[\s\S]*?\n      \};/);
  assert.ok(wrapper, '401 wrapper exists');
  assert.match(wrapper[0], /currentUser = null;\r?\n\s*clearSessionHint\(\);/, 'expired sessions remove the hint before showing login');
});

test('admin assets are cache-busted after the sign-in improvement', () => {
  assert.match(html, /assets\/css\/admin\.css\?v=20261127g/, 'admin stylesheet cache key changed with the UI');
  assert.match(html, /assets\/js\/admin\.js\?v=20261127f/, 'admin script cache key changed with the behaviour');
  assert.match(html, /assets\/js\/admin-sync\.js\?v=20261202-sync-authoritative1/, 'sync bridge cache key changed with the authoritative-section guard');
  assert.match(html, /assets\/css\/pro-light\.css\?v=20261126f/, 'shared theme cache key is preserved');
});
