(function () {
  'use strict';

  var state = { items: [], loaded: false };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sessionConfirmed() {
    var app = document.getElementById('admin-app');
    var login = document.getElementById('login-screen');
    return !!(app && !app.classList.contains('hidden') && login && login.classList.contains('hidden'));
  }

  function req(path) {
    return fetch(path, {
      method: 'GET',
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (payload) {
        if (!res.ok) {
          if (res.status === 401) {
            document.cookie = 'as_admin_hint=; Path=/; Max-Age=0; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
          }
          var err = new Error((payload && payload.error) || ('Request failed (' + res.status + ')'));
          err.status = res.status;
          throw err;
        }
        return payload;
      });
    });
  }

  function isPartnerEnquiry(e) {
    if (!e) return false;
    var type = String(e.enquiryType || '').toLowerCase();
    var source = String(e.source || '').toLowerCase();
    var product = String(e.product || '').toLowerCase();
    return type === 'partner' || source.indexOf('partner') !== -1 || product.indexOf('partner') !== -1;
  }

  function waLink(phone, text) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10) digits = '91' + digits;
    var base = 'https://wa.me/' + digits;
    return text ? base + '?text=' + encodeURIComponent(text) : base;
  }

  function actionIcons(a) {
    var name = a.name || 'Partner';
    var role = a.product || 'Partner';
    var text = 'Hello ' + name + ',\n\nThank you for your interest in partnering with AS Financial Services & Solutions (' + role + ').\n\n';
    var wa = waLink(a.phone, text);
    var phoneDigits = String(a.phone || '').replace(/[^\d+]/g, '');
    var out = [];
    if (wa) out.push('<a class="icon-btn" href="' + esc(wa) + '" target="_blank" rel="noopener" title="WhatsApp" aria-label="WhatsApp partner" style="display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;border:1px solid #dbe7dd;background:#f3fbf5;color:#166534;text-decoration:none"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.94 11.94 0 0012.02 0C5.39 0 .02 5.37 .02 12c0 2.12.55 4.19 1.6 6.02L0 24l6.15-1.6A11.95 11.95 0 0012.02 24C18.64 24 24 18.63 24 12c0-3.2-1.25-6.21-3.48-8.52zM12.02 21.8c-1.86 0-3.68-.5-5.27-1.44l-.38-.22-3.65.95.98-3.56-.25-.4A9.85 9.85 0 012.2 12c0-5.42 4.41-9.82 9.82-9.82S21.84 6.58 21.84 12s-4.4 9.8-9.82 9.8zm5.4-7.35c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51-.17-.01-.37-.01-.57-.01-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.9 1.22 3.1.15.2 2.1 3.2 5.09 4.49.71.31 1.27.49 1.7.63.72.23 1.37.2 1.89.12.58-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35z"></path></svg></a>');
    if (phoneDigits) out.push('<a class="icon-btn" href="tel:' + esc(phoneDigits) + '" title="Call" aria-label="Call partner" style="display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;border:1px solid #dbe6f2;background:#f4f8fd;color:#1d4f91;text-decoration:none"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.79 19.79 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0122 16.92z"/></svg></a>');
    if (a.email) out.push('<a class="icon-btn" href="mailto:' + esc(a.email) + '" title="Email" aria-label="Email partner" style="display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;border:1px solid #eadfd2;background:#fdf8f2;color:#8a5a1e;text-decoration:none"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg></a>');
    return out.length ? out.join(' ') : '<span class="muted">-</span>';
  }

  function render() {
    var list = document.getElementById('partner-enquiries-list');
    var summary = document.getElementById('partner-enquiries-summary');
    if (!list) return;
    var items = (state.items || []).slice().sort(function (a, b) {
      return String(b.receivedAt || b.createdAt || '').localeCompare(String(a.receivedAt || a.createdAt || ''));
    }).slice(0, 30);
    if (summary) summary.textContent = (state.items || []).length + ' partner enquiry(s)';
    if (!items.length) {
      list.innerHTML = '<div class="muted" style="padding:10px 0">No partner enquiries yet.</div>';
      return;
    }
    list.innerHTML = '<div class="table-wrap"><table class="a-table responsive-cards"><thead><tr><th scope="col">Partner</th><th scope="col">Type</th><th scope="col">Contact</th><th scope="col">Message</th><th scope="col">Received</th><th scope="col">Actions</th></tr></thead><tbody>' +
      items.map(function (a) {
        var who = esc(a.name || 'Partner');
        var type = esc(a.product || 'Partner');
        var phone = esc(a.phone || '');
        var city = esc(a.city || '');
        var when = esc((a.receivedAt || a.createdAt) ? new Date(a.receivedAt || a.createdAt).toLocaleString() : '');
        var msg = esc(a.message || '');
        return '<tr>' +
          '<td data-label="Partner"><strong>' + who + '</strong>' + (city ? '<div class="muted">' + city + '</div>' : '') + '</td>' +
          '<td data-label="Type">' + type + '</td>' +
          '<td data-label="Contact">' + phone + (a.email ? '<div class="muted">' + esc(a.email) + '</div>' : '') + '</td>' +
          '<td data-label="Message">' + (msg || '<span class="muted">-</span>') + '</td>' +
          '<td data-label="Received">' + (when || '<span class="muted">-</span>') + '</td>' +
          '<td data-label="Actions">' + actionIcons(a) + '</td>' +
        '</tr>';
      }).join('') +
    '</tbody></table></div>';
  }

  function load(force) {
    if (!sessionConfirmed()) return Promise.resolve();
    if (state.loaded && !force) { render(); return Promise.resolve(); }
    return req('api/enquiries').then(function (data) {
      var enquiries = Array.isArray(data && data.enquiries) ? data.enquiries : (Array.isArray(data) ? data : []);
      state.items = enquiries.filter(isPartnerEnquiry);
      state.loaded = true;
      render();
    }).catch(function (err) {
      var list = document.getElementById('partner-enquiries-list');
      if (list) list.innerHTML = '<p class="muted">Could not load partner enquiries. ' + esc(err && err.message || 'Please try again.') + '</p>';
    });
  }

  function bind() {
    var refresh = document.getElementById('partner-enquiries-refresh');
    if (refresh && !refresh.dataset.bound) {
      refresh.dataset.bound = '1';
      refresh.addEventListener('click', function () { load(true); });
    }
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-view="partner-enquiries"], #sidebar-partner-enquiries-link') : null;
      if (t) setTimeout(function () { load(false); }, 120);
    });
  }

  function boot() {
    if (!document.getElementById('partner-enquiries-list')) { setTimeout(boot, 500); return; }
    bind();
    if (sessionConfirmed()) load(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
