/* Shared client for the optional Node backend (server/index.js).
 * Auth uses HttpOnly session cookies set by the server. A CSRF token is
 * returned by login/session and sent on mutating requests. Every call fails
 * soft: without a backend the site keeps using browser-local/demo data. */
(function () {
  'use strict';

  var TOKEN_KEY = 'as_api_token'; // legacy cleanup only
  var probe = null;
  var probeAt = 0;
  var csrfToken = '';

  function clearLegacyToken() {
    try { localStorage.removeItem(TOKEN_KEY); } catch (error) { /* storage blocked */ }
  }

  function setCsrf(token) {
    csrfToken = typeof token === 'string' ? token : '';
  }

  function request(path, options) {
    var opts = options || {};
    var method = String(opts.method || 'GET').toUpperCase();
    var headers = { accept: 'application/json' };
    if (opts.body !== undefined) headers['content-type'] = 'application/json';
    if (csrfToken && method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      headers['x-csrf-token'] = csrfToken;
    }

    return fetch(path, {
      method: method,
      headers: headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: 'no-store',
      credentials: 'same-origin'
    }).then(function (response) {
      return response.json().catch(function () { return null; }).then(function (payload) {
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) setCsrf('');
          var error = new Error((payload && payload.error) || ('Request failed (' + response.status + ')'));
          error.status = response.status;
          error.payload = payload;
          throw error;
        }
        return payload;
      });
    });
  }

  function available(force) {
    var now = Date.now();
    if (!force && probe && (now - probeAt) < 15000) return probe;
    probeAt = now;
    probe = request('api/health')
      .then(function (payload) { return !!(payload && payload.ok); })
      .catch(function () { return false; });
    return probe;
  }

  window.ASBackend = {
    available: available,
    request: request,
    csrf: function () { return csrfToken; },
    // Legacy helpers (no-op for cookie auth); kept so older code paths don't break.
    token: function () { return ''; },
    setToken: function () { clearLegacyToken(); },
    content: function (scope) {
      return available().then(function (ok) {
        if (!ok) return null;
        return request('api/content' + (scope === 'admin' ? '?scope=admin' : ''));
      });
    },
    login: function (email, password) {
      return request('api/login', { method: 'POST', body: { email: email, password: password } }).then(function (result) {
        clearLegacyToken();
        if (result) setCsrf(result.csrfToken);
        return result;
      });
    },
    logout: function () {
      return request('api/logout', { method: 'POST' }).catch(function () { return null; }).then(function (result) {
        clearLegacyToken();
        setCsrf('');
        return result;
      });
    },
    // Local frontend uses a calm helper so a signed-out visitor does not create
    // failed /api/session requests in the browser console. The helper asks the
    // backend for the same session and returns { signedIn: false } for 401.
    session: function () {
      return request('api/admin/session-status').then(function (result) {
        if (!result || result.signedIn === false) {
          var error = new Error('No active session');
          error.status = 401;
          throw error;
        }
        if (result) setCsrf(result.csrfToken);
        return result;
      });
    },
    publish: function (section, value) {
      return request('api/content/' + section, { method: 'PUT', body: value });
    },
    saveCollection: function (name, value) {
      return request('api/admin/store/' + name, { method: 'PUT', body: value });
    },
    enquire: function (payload) {
      return request('api/enquiries', { method: 'POST', body: payload });
    }
  };
})();
