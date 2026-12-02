'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('PostgreSQL notification path is idempotent and concurrency-safe', () => {
  const sql = read('server/store-pg.js');
  assert.ok(sql.includes("pg_advisory_xact_lock(hashtext('notifications-sync'))"), 'sync uses a transaction-scoped advisory lock');
  assert.ok(/ON CONFLICT \(dedupe_key\) DO UPDATE/.test(sql), 'inserts are idempotent by dedupe key');
  assert.ok(/WHERE notifications\.state = 'superseded'/.test(sql), 'benign conflicts preserve acknowledgement/dismissal state');
  assert.ok(/SELECT \* FROM notifications WHERE dedupe_key = \$1 LIMIT 1/.test(sql), 'benign conflict returns the existing row');
  assert.ok(sql.includes('REQUIRED_NOTIFICATION_COLUMNS'), 'table mode requires the expected schema');
  assert.ok(/LIMIT \$[\s\S]{0,40}OFFSET \$/.test(sql), 'list query uses SQL LIMIT/OFFSET');
  assert.ok(sql.includes("meta->'acknowledgedBy'") && sql.includes("meta->'dismissedBy'"), 'actor metadata is persisted');
});

test('Pending notification migration keeps dedupe, indexes, and independent history', () => {
  const sql = read('server/migrations-pending/007_notifications.sql');
  assert.ok(/dedupe_key\s+TEXT NOT NULL UNIQUE/.test(sql), 'dedupe key is unique');
  assert.ok(/CREATE INDEX IF NOT EXISTS idx_notifications_pending/.test(sql), 'pending index present');
  assert.ok(/CREATE INDEX IF NOT EXISTS idx_notifications_state/.test(sql), 'state index present');
  assert.ok(sql.includes('acknowledged_at, dismissed_at'), 'backfill populates both history timestamps');
  assert.ok(/state IN \([^)]*'completed'[^)]*'superseded'/.test(sql), 'migration accepts every notification state');
  assert.ok(/WHEN lower\(COALESCE\(item->>'state', ''\)\) = 'completed'/.test(sql), 'backfill preserves completed state');
  assert.ok(/meta\.acknowledgedBy \/ meta\.dismissedBy/.test(sql), 'migration documents actor metadata');
  assert.ok(!fs.existsSync(path.join(ROOT, 'server', 'migrations', '007_notifications.sql')), 'migration is not auto-applied');
});

test('Ownership checks and audit events are enforced on notification mutations', () => {
  const js = read('server/index.js');
  assert.ok(js.includes('async function authorizeNotificationAction('), 'ownership helper present');
  assert.ok(js.includes("type: 'notification.permission_denied'"), 'denials are audited');
  assert.ok(js.includes("const action = acknowledged ? 'notification.acknowledged' : dismissed ? 'notification.dismissed' : 'notification.updated'"), 'acknowledgement and dismissal audit types are mapped');
  assert.ok(js.includes('audit(req, { type: action,'), 'mutation action is audited');
  assert.ok(js.includes("type: 'notification.dismissed'"), 'dismissals are audited');
  assert.ok(/roleAtLeast\(role, 'admin'\)/.test(js), 'admin role bypass is explicit');
});

test('Legacy JSON fallback keeps acknowledgement and dismissal history', () => {
  const js = read('server/index.js');
  assert.ok(/existing\.acknowledged \|\| existing\.acknowledgedAt/.test(js), 'acknowledgement cannot be cleared');
  assert.ok(/existing\.dismissed \|\| existing\.dismissedAt/.test(js), 'dismissal cannot be cleared');
  const helper = read('server/notification-history.js');
  assert.ok(helper.includes('trimNotificationHistory'), 'retention helper present');
  assert.ok(helper.includes("const TERMINAL_STATES = ['acknowledged', 'dismissed', 'completed', 'superseded']"), 'terminal states are protected for every notification type');
  assert.ok(helper.includes('if (TERMINAL_STATES.includes(state)) return true;'), 'state-based history is retained');
  assert.ok(js.includes("if (collection === 'notifications') items = trimNotificationHistory(items);"), 'JSON writes use history retention');
});

test('Whole-collection notification writes cannot replace server history', () => {
  const js = read('server/index.js');
  assert.ok(js.includes("if (name === 'notifications') {"), 'notification store PUT is guarded');
  assert.ok(js.includes('res.status(409).json({ ok: false, error: \'Notification history is server-authoritative.'), 'guarded PUT returns 409');
  assert.ok(js.includes('const allowedStates = [\'pending\', \'acknowledged\', \'dismissed\', \'completed\', \'superseded\']'), 'PATCH accepts the completed state');
});

test('Notification state counts come from the server for every state', () => {
  const js = read('server/index.js');
  assert.ok(js.includes('function notificationStateCounts(items)'), 'JSON state-count helper present');
  assert.ok(js.includes('payload.stateCounts = notificationStateCountsOut || notificationStateCounts(items);'), 'JSON response includes stateCounts');
  assert.ok(js.includes("if (state === 'unread') {"), 'JSON unread filter excludes terminal states');
  assert.ok(js.includes('stateCounts: page.stateCounts'), 'PG response includes stateCounts');
  const pg = read('server/store-pg.js');
  assert.ok(pg.includes('if (opts.unread) where.push(\'read = FALSE\');'), 'PG unread filter includes read=false');
  assert.ok(pg.includes("COUNT(*) FILTER (WHERE state = 'pending' AND read = FALSE)::int AS unread"), 'PG computes unread counts');
});

test('Paginated notification client never replaces the server collection', () => {
  const authoritativeSections = (source) => {
    const match = source.match(/var SERVER_AUTHORITATIVE = \{([^}]*)\}/);
    return match ? match[1] : '';
  };
  const sync = read('assets/js/admin-sync.js');
  const syncSections = authoritativeSections(sync);
  assert.ok(syncSections.includes('notifications: true') && syncSections.includes('leads: true'), 'notifications and leads are server-authoritative');
  assert.ok(syncSections.includes('testimonials: true'), 'reviews are server-authoritative');
  assert.ok(syncSections.includes('images: true'), 'card images are server-authoritative');
  assert.ok(sync.includes('if (SERVER_AUTHORITATIVE[name]) return;'), 'authoritative collections are never pushed by the sync bridge');
  assert.ok(!sync.includes("if (sectionType === 'admin' && SERVER_AUTHORITATIVE[name]) return;"), 'the admin-only guard no longer leaks content writes');
  assert.ok(sync.includes("api.request(path, { method: 'PUT', body: value })"), 'other admin collections still sync');
  const siteSync = read('site/public/assets/js/admin-sync.js');
  const siteSyncSections = authoritativeSections(siteSync);
  assert.ok(siteSyncSections.includes('notifications: true') && siteSyncSections.includes('leads: true'), 'deployed admin sync is server-authoritative for notifications and leads');
  assert.ok(siteSyncSections.includes('testimonials: true') && siteSyncSections.includes('images: true'), 'deployed admin sync is server-authoritative for reviews and images');
  assert.ok(siteSync.includes('if (SERVER_AUTHORITATIVE[name]) return;'), 'deployed sync bridge skips authoritative content collections');
  assert.ok(!siteSync.includes("if (sectionType === 'admin' && SERVER_AUTHORITATIVE[name]) return;"), 'deployed sync bridge no longer leaks content writes');
  const admin = read('assets/js/admin.js');
  assert.ok(admin.includes("api.request('api/admin/notifications/' + encodeURIComponent(id)"), 'individual notification mutations use dedicated endpoints');
});

test('Sync bridge never pushes server-authoritative collections', () => {
  const vm = require('node:vm');
  const files = ['assets/js/admin-sync.js', 'site/public/assets/js/admin-sync.js'];

  function load(file) {
    const requests = [];
    const listeners = {};
    const storage = () => ({
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {}
    });
    const api = {
      available: () => Promise.resolve(true),
      content: () => Promise.resolve(null),
      request: (path, options) => {
        requests.push({ path, options });
        return Promise.resolve({});
      }
    };
    const sandbox = {
      window: { ASBackend: api },
      document: {
        body: null,
        cookie: '',
        addEventListener: (name, fn) => { listeners[name] = fn; },
        dispatchEvent: () => {},
        createElement: () => ({ classList: { add() {}, remove() {} }, dataset: {}, setAttribute() {}, appendChild() {} })
      },
      localStorage: storage(),
      sessionStorage: storage(),
      setTimeout: (fn) => { fn(); return 0; },
      clearTimeout: () => {},
      console: { info() {}, warn() {}, error() {} },
      Promise,
      JSON,
      Object,
      String,
      Number,
      Array,
      Date,
      encodeURIComponent
    };
    sandbox.window.localStorage = sandbox.localStorage;
    vm.runInNewContext(read(file), sandbox, { filename: file });
    return {
      requests,
      fire(key, value) {
        const handler = listeners['as:store'];
        assert.equal(typeof handler, 'function', file + ' must register an as:store listener');
        handler({ detail: { key, value } });
      }
    };
  }

  files.forEach((file) => {
    const bridge = load(file);
    // Authoritative content collections are written by admin.js explicitly.
    bridge.fire('as_testimonials', [{ id: 'GREV-1' }]);
    bridge.fire('as_content_images', { 'home-loan': 'data:image/png;base64,AA' });
    // Authoritative admin collections use dedicated endpoints.
    bridge.fire('as_leads', [{ id: 'LEAD-1' }]);
    bridge.fire('as_notifications', [{ id: 'NOTE-1' }]);
    assert.deepEqual(bridge.requests, [], file + ' must not PUT authoritative collections');
    // Non-authoritative content still syncs through the bridge.
    bridge.fire('as_gallery', [{ id: 'IMG-1' }]);
    assert.equal(bridge.requests.length, 1, file + ' must still sync non-authoritative collections');
    assert.equal(bridge.requests[0].path, 'api/content/gallery');
    assert.equal(bridge.requests[0].options.method, 'PUT');
  });
});
