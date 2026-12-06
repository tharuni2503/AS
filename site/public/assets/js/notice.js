(function () {
  'use strict';
  var KEY_PREFIX = 'as_notice_seen_v2_';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function noticeKey(notice, idx) {
    var id = notice && (notice.id || notice._id);
    if (id) return KEY_PREFIX + String(id);
    var sig = notice && notice.image ? String(notice.image).slice(-24) : String((notice && notice.title) || '');
    return KEY_PREFIX + idx + '_' + sig.length;
  }
  function wasSeen(key) {
    try { return sessionStorage.getItem(key) === '1'; } catch (e) { return false; }
  }
  function markSeen(key) {
    try { sessionStorage.setItem(key, '1'); } catch (e) {}
  }

  function getQueue(data) {
    var list = Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : []);
    var out = [];
    list.forEach(function (n, idx) {
      if (!n || !n.enabled || (!n.image && !n.title && !n.message)) return;
      var key = noticeKey(n, idx);
      if (n.showOnce !== false && wasSeen(key)) return;
      out.push({ notice: n, key: key });
    });
    return out;
  }

  function showNext(queue) {
    if (!queue.length) return;
    var item = queue.shift();
    show(item.notice, item.key, function () { showNext(queue); });
  }

  function show(notice, key, onDone) {
    if (document.getElementById('asNoticeModal')) return;
    var link = String(notice.buttonHref || '').trim();
    var hasImage = !!notice.image;
    var hasText = !hasImage && !!(notice.title || notice.message || notice.buttonText);
    var wrap = document.createElement('div');
    wrap.id = 'asNoticeModal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:12000;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(15,23,42,.56);backdrop-filter:blur(4px)';
    var card = document.createElement('div');
    card.style.cssText = 'width:min(100%,' + (hasText ? '560px' : '760px') + ');background:' + (hasText ? '#fff' : 'transparent') + ';border-radius:18px;overflow:visible;box-shadow:' + (hasText ? '0 24px 70px rgba(0,0,0,.28)' : 'none') + ';position:relative';
    var imgTag = hasImage ? '<img src="' + esc(notice.image) + '" alt="Popup" style="width:100%;height:auto;max-height:88vh;object-fit:contain;display:block;background:transparent;border-radius:18px;' + (link ? 'cursor:pointer;' : '') + '">' : '';
    var img = imgTag ? (link ? '<a id="asNoticeLink" href="' + esc(link) + '" style="display:block;line-height:0;border-radius:18px">' + imgTag + '</a>' : imgTag) : '';
    var btn = notice.buttonText ? '<a class="btn btn--primary" href="' + esc(link || 'contact.html#enquiry') + '" id="asNoticeAction">' + esc(notice.buttonText) + '</a>' : '';
    var textBlock = hasText ? (
      '<div style="padding:24px;background:#fff;border-radius:18px">' +
        (notice.title ? '<h3 style="margin:0 0 10px;font-size:1.9rem;line-height:1.15;color:#1d3e69;font-family:var(--serif,Georgia,serif)">' + esc(notice.title) + '</h3>' : '') +
        (notice.message ? '<p style="margin:0;color:#5b6472;line-height:1.8;white-space:pre-line">' + esc(notice.message) + '</p>' : '') +
        ((btn) ? '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:20px">' + btn + '<button type="button" class="btn btn--outline" id="asNoticeDismiss">Close</button></div>' : '') +
      '</div>'
    ) : '';
    card.innerHTML =
      '<button type="button" id="asNoticeClose" aria-label="Close popup" style="position:absolute;top:-10px;right:-10px;width:40px;height:40px;border:0;border-radius:999px;background:rgba(255,255,255,.96);cursor:pointer;font-size:22px;line-height:1;z-index:2;box-shadow:0 8px 18px rgba(0,0,0,.22)">\u00D7</button>' +
      img + textBlock;
    wrap.appendChild(card);
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      markSeen(key);
      wrap.remove();
      if (typeof onDone === 'function') onDone();
    }
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.body.appendChild(wrap);
    card.querySelector('#asNoticeClose').addEventListener('click', close);
    var dismiss = card.querySelector('#asNoticeDismiss');
    if (dismiss) dismiss.addEventListener('click', close);
    var action = card.querySelector('#asNoticeAction');
    if (action) action.addEventListener('click', function () { markSeen(key); });
    var linkEl = card.querySelector('#asNoticeLink');
    if (linkEl) linkEl.addEventListener('click', function () { markSeen(key); });
    document.addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); }
    });
  }

  function waitForSplashThen(fn) {
    var splash = document.getElementById('asSplash') || document.getElementById('splash');
    if (!splash) { fn(); return; }
    if (splash.classList.contains('is-done') || splash.style.display === 'none') { setTimeout(fn, 50); return; }
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      try { obs.disconnect(); } catch (e) {}
      try { bodyObs.disconnect(); } catch (e) {}
      clearTimeout(timer);
      // small delay so splash fade-out starts/feels complete
      setTimeout(fn, 120);
    }
    var obs = new MutationObserver(function () {
      if (!document.getElementById(splash.id) || splash.classList.contains('is-done') || splash.style.display === 'none') finish();
    });
    obs.observe(splash, { attributes: true, attributeFilter: ['class', 'style'] });
    // also watch for splash removal
    var bodyObs = new MutationObserver(function () {
      if (!document.getElementById(splash.id)) finish();
    });
    if (splash.parentNode) bodyObs.observe(splash.parentNode, { childList: true });
    var timer = setTimeout(finish, 25000);
  }

  function init() {
    var page = document.body && document.body.getAttribute('data-page');
    if (page !== 'home') return;
    waitForSplashThen(function () {
      fetch('api/content', { headers: { accept: 'application/json' }, cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          var queue = getQueue(data && data.notice);
          showNext(queue);
        }).catch(function () {});
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
