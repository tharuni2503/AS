(function () {
  'use strict';

  var DEFAULT_JOBS = [
    { id:'JOB-1', title:'Loan Advisor (Customer Support)', department:'Sales & Advisory', type:'Full-time', location:'Hyderabad, Telangana', experience:'0-2 years', summary:'Help customers understand loan options, collect basic details, and guide them to the right next step.', responsibilities:['Handle inbound/outbound customer enquiries','Explain loan options and required documents clearly','Coordinate with lenders and internal team for follow-ups'], requirements:['Good communication in Telugu/English/Hindi (preferred)','Basic knowledge of loans or willingness to learn','Comfortable with phone and WhatsApp follow-ups'], applyEmail:'asfinancialservicesandsolution@gmail.com', applyPhone:'+91 91827 03079', active:true, published:true, order:1 },
    { id:'JOB-2', title:'Business Development Executive', department:'Business Development', type:'Full-time', location:'Hyderabad, Telangana', experience:'1-3 years', summary:'Build referral partnerships and connect customers with suitable loan solutions through trusted outreach.', responsibilities:['Develop referral partner relationships','Identify customers with home/business/personal loan needs','Maintain follow-up records and support conversions'], requirements:['Field or sales experience preferred','Strong local network is a plus','Professional and customer-friendly communication'], applyEmail:'asfinancialservicesandsolution@gmail.com', applyPhone:'+91 91827 03079', active:true, published:true, order:2 },
    { id:'JOB-3', title:'Documentation & Operations Coordinator', department:'Operations', type:'Full-time', location:'Medipalli, Hyderabad', experience:'0-2 years', summary:'Support loan application processing with document checks, coordination, and status follow-ups.', responsibilities:['Collect and verify customer documents','Coordinate application status with lenders/partners','Maintain accurate records and timely updates'], requirements:['Basic computer and documentation skills','Attention to detail and organised work style','Prior loan/finance office experience is a plus'], applyEmail:'asfinancialservicesandsolution@gmail.com', applyPhone:'+91 91827 03079', active:true, published:true, order:3 }
  ];
  var state = { jobs: [], applications: [], loaded: false, csrf: '', usedDefaults: false };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function uid() { return 'JOB-' + Math.random().toString(36).slice(2, 8).toUpperCase(); }

  function req(path, options) {
    var opts = options || {};
    var method = String(opts.method || 'GET').toUpperCase();
    var headers = { accept: 'application/json' };
    if (opts.body !== undefined) headers['content-type'] = 'application/json';
    if (state.csrf && method !== 'GET' && method !== 'HEAD') headers['x-csrf-token'] = state.csrf;
    return fetch(path, {
      method: method, headers: headers, credentials: 'same-origin', cache: 'no-store',
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (payload) {
        if (!res.ok) {
          if (res.status === 401) {
            document.cookie = 'as_admin_hint=; Path=/; Max-Age=0; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
          }
          var err = new Error((payload && payload.error) || ('Request failed (' + res.status + ')'));
          err.status = res.status; throw err;
        }
        return payload;
      });
    });
  }

  function getCsrf() {
    return req('api/admin/session-status').then(function (s) {
      state.csrf = (s && s.csrfToken) || state.csrf || '';
      return s;
    }).catch(function () { return null; });
  }

  function normalize(job, index) {
    job = job && typeof job === 'object' ? job : {};
    var arr = function (v) { return Array.isArray(v) ? v.map(function (x) { return String(x || '').trim(); }).filter(Boolean) : []; };
    return {
      id: String(job.id || ('JOB-' + (index + 1))),
      title: String(job.title || ''),
      department: String(job.department || ''),
      type: String(job.type || 'Full-time'),
      location: String(job.location || 'Hyderabad, Telangana'),
      experience: String(job.experience || ''),
      summary: String(job.summary || ''),
      responsibilities: arr(job.responsibilities),
      requirements: arr(job.requirements),
      applyEmail: String(job.applyEmail || 'asfinancialservicesandsolution@gmail.com'),
      applyPhone: String(job.applyPhone || '+91 91827 03079'),
      active: job.active !== false,
      published: job.published !== false,
      order: Number(job.order || (index + 1))
    };
  }

  function toast(msg) {
    var host = document.getElementById('toast-host');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'a-toast';
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }

  function render() {
    var list = document.getElementById('jobs-admin-list');
    var summary = document.getElementById('jobs-admin-summary');
    if (!list) return;
    var jobs = state.jobs.slice().sort(function (a,b){ return (a.order-b.order) || a.title.localeCompare(b.title); });
    var published = jobs.filter(function (j) { return j.published && j.active; }).length;
    if (summary) summary.textContent = jobs.length + ' job(s) · ' + published + ' published on website' + (state.usedDefaults ? ' (sample defaults shown — save to store)' : '');
    if (!jobs.length) {
      list.innerHTML = '<div class="muted" style="padding:10px 0">No job openings yet. Click “Add job opening”.</div>';
      return;
    }
    var note = state.usedDefaults ? '<div style="padding:12px 14px;border:1px dashed #d7deea;border-radius:12px;background:#f8fafc;margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="muted">Sample jobs are shown. Save them to admin storage so you can manage them.</span><button type="button" class="a-btn a-btn-light" id="jobs-save-defaults">Save sample jobs</button></div>' : '';
    list.innerHTML = note + '<div class="table-wrap"><table class="a-table responsive-cards"><thead><tr><th scope="col">Job title</th><th scope="col">Department</th><th scope="col">Type</th><th scope="col">Location</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead><tbody>' +
      jobs.map(function (job) {
        var status = (job.published && job.active) ? '<span class="pill pill--good">Published</span>' : '<span class="pill">Hidden</span>';
        return '<tr>' +
          '<td data-label="Job title"><strong>' + esc(job.title) + '</strong>' + (job.experience ? '<div class="muted">' + esc(job.experience) + '</div>' : '') + '</td>' +
          '<td data-label="Department">' + esc(job.department || '-') + '</td>' +
          '<td data-label="Type">' + esc(job.type || '-') + '</td>' +
          '<td data-label="Location">' + esc(job.location || '-') + '</td>' +
          '<td data-label="Status">' + status + '</td>' +
          '<td data-label="Actions"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            '<button type="button" class="a-btn a-btn-light a-btn-sm" data-job-edit="' + esc(job.id) + '" title="Edit" aria-label="Edit job">' +
              '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/></svg>' +
            '</button>' +
            '<button type="button" class="a-btn a-btn-light a-btn-sm" data-job-toggle="' + esc(job.id) + '" title="' + ((job.published && job.active) ? 'Hide' : 'Publish') + '" aria-label="' + ((job.published && job.active) ? 'Hide job' : 'Publish job') + '">' +
              ((job.published && job.active)
                ? '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C7 20 2.73 16.11 1 12c.73-1.73 1.87-3.29 3.32-4.58M9.9 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.89 11 8a11.8 11.8 0 0 1-2.16 3.19"/><path d="M1 1l22 22"/><path d="M9.88 9.88A3 3 0 0 0 12 15a3 3 0 0 0 2.12-.88"/></svg>'
                : '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12Z"/><circle cx="12" cy="12" r="3"/></svg>') +
            '</button>' +
            '<button type="button" class="a-btn a-btn-danger a-btn-sm" data-job-delete="' + esc(job.id) + '" title="Delete" aria-label="Delete job">' +
              '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>' +
            '</button>' +
          '</div></td>' +
        '</tr>';
      }).join('') +
    '</tbody></table></div>';
    list.querySelectorAll('[data-job-edit]').forEach(function (btn) { btn.addEventListener('click', function () { editJob(btn.getAttribute('data-job-edit')); }); });
    list.querySelectorAll('[data-job-toggle]').forEach(function (btn) { btn.addEventListener('click', function () { toggleJob(btn.getAttribute('data-job-toggle')); }); });
    list.querySelectorAll('[data-job-delete]').forEach(function (btn) { btn.addEventListener('click', function () { deleteJob(btn.getAttribute('data-job-delete')); }); });
    var saveDefaults = document.getElementById('jobs-save-defaults');
    if (saveDefaults) saveDefaults.addEventListener('click', function () { state.usedDefaults = false; saveJobs(); });
  }

  function waLink(phone, text) {
    var digits = String(phone||'').replace(/[^0-9]/g,'');
    if (digits.length === 10) digits = '91' + digits;
    if (!digits) return '';
    return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(text || '');
  }
  function mailLink(email, subject, body) {
    if (!email) return '';
    return 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent(subject||'') + '&body=' + encodeURIComponent(body||'');
  }
  function actionIcons(a) {
    var role = a.position || a.product || 'Role';
    var name = a.name || 'Applicant';
    var text = 'Hello ' + name + ',\n\nThank you for applying for ' + role + ' at AS Financial Services & Solutions.\n\n';
    var wa = waLink(a.phone, text);
    var waBtn = wa ? '<a class="icon-btn" href="'+esc(wa)+'" target="_blank" rel="noopener" title="WhatsApp" aria-label="WhatsApp applicant" style="display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;border:1px solid #dbe7dd;background:#f3fbf5;color:#166534;text-decoration:none"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.94 11.94 0 0012.02 0C5.39 0 .02 5.37.02 12c0 2.12.55 4.19 1.6 6.02L0 24l6.15-1.6A11.95 11.95 0 0012.02 24C18.64 24 24 18.63 24 12c0-3.2-1.25-6.21-3.48-8.52zM12.02 21.8c-1.86 0-3.68-.5-5.27-1.44l-.38-.23-3.65.95.97-3.56-.25-.37A9.75 9.75 0 012.22 12c0-5.4 4.4-9.8 9.8-9.8 2.62 0 5.08 1.02 6.93 2.87A9.73 9.73 0 0121.82 12c0 5.4-4.4 9.8-9.8 9.8zm5.38-7.33c-.29-.15-1.73-.86-2-.95-.27-.1-.46-.15-.66.15-.2.29-.76.95-.93 1.14-.17.2-.34.22-.63.07-.29-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.03-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.51.15-.17.2-.29.29-.49.1-.2.05-.37-.02-.52-.08-.15-.66-1.59-.91-2.18-.24-.58-.49-.5-.66-.5h-.56c-.2 0-.52.07-.79.37-.27.29-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.21 5.08 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.73-.71 1.98-1.39.24-.68.24-1.27.17-1.39-.07-.12-.27-.2-.56-.34z"/></svg></a>' : '';
    return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' + waBtn + '</div>';
  }

  function renderApplications() {
    var list = document.getElementById('jobs-admin-apps');
    var summary = document.getElementById('jobs-admin-apps-summary');
    if (!list) return;
    var apps = (state.applications || []).slice().sort(function(a,b){ return String(b.receivedAt||'').localeCompare(String(a.receivedAt||'')); }).slice(0, 20);
    if (summary) summary.textContent = (state.applications || []).length + ' application(s)';
    if (!apps.length) {
      list.innerHTML = '<div class="muted" style="padding:10px 0">No job applications yet.</div>';
      return;
    }
    list.innerHTML = '<div class="table-wrap"><table class="a-table responsive-cards"><thead><tr><th scope="col">Applicant</th><th scope="col">Role</th><th scope="col">Contact</th><th scope="col">Message</th><th scope="col">Received</th><th scope="col">Actions</th></tr></thead><tbody>' +
      apps.map(function (a) {
        var who = esc(a.name || 'Applicant');
        var role = esc(a.position || a.product || 'Role');
        var phone = esc(a.phone || '');
        var city = esc(a.city || '');
        var when = esc(a.receivedAt ? new Date(a.receivedAt).toLocaleString() : '');
        var msg = esc(a.message || '');
        return '<tr>' +
          '<td data-label="Applicant"><strong>' + who + '</strong>' + (city ? '<div class="muted">' + city + '</div>' : '') + '</td>' +
          '<td data-label="Role">' + role + '</td>' +
          '<td data-label="Contact">' + phone + (a.email ? '<div class="muted">' + esc(a.email) + '</div>' : '') + '</td>' +
          '<td data-label="Message">' + (msg || '<span class="muted">-</span>') + '</td>' +
          '<td data-label="Received">' + (when || '<span class="muted">-</span>') + '</td>' +
          '<td data-label="Actions">' + actionIcons(a) + '</td>' +
        '</tr>';
      }).join('') +
    '</tbody></table></div>';
  }

  function sessionConfirmed() {
    const app = document.getElementById('admin-app');
    const login = document.getElementById('login-screen');
    return !!(app && !app.classList.contains('hidden') && login && login.classList.contains('hidden'));
  }

  function loadAll(force) {
    if (state.loaded && !force) { render(); renderApplications(); return Promise.resolve(); }
    return getCsrf().then(function () {
      var enquiriesReq = sessionConfirmed()
        ? req('api/enquiries').catch(function () { return { enquiries: [] }; })
        : Promise.resolve({ enquiries: [] });
      return Promise.all([
        req('api/content?scope=admin'),
        enquiriesReq
      ]);
    }).then(function (results) {
      var data = results[0] || {};
      var enq = results[1] || {};
      var jobs = Array.isArray(data.jobs) ? data.jobs : [];
      var enquiries = Array.isArray(enq.enquiries) ? enq.enquiries : (Array.isArray(enq) ? enq : []);
      state.usedDefaults = jobs.length === 0;
      state.jobs = (jobs.length ? jobs : DEFAULT_JOBS).map(normalize);
      state.applications = enquiries.filter(function (e) {
        return e && (String(e.enquiryType || '').toLowerCase() === 'career' || String(e.source || '').toLowerCase().indexOf('career') !== -1);
      });
      state.loaded = true;
      render();
      renderApplications();
    }).catch(function (err) {
      var list = document.getElementById('jobs-admin-list');
      if (list) list.innerHTML = '<p class="muted">Could not load careers data. ' + esc(err && err.message || 'Please try again.') + '</p>';
    });
  }

  function saveJobs() {
    return getCsrf().then(function () {
      return req('api/content/jobs', { method: 'PUT', body: state.jobs });
    }).then(function () {
      state.loaded = true;
      render();
      toast('Job openings saved.');
    }).catch(function (err) {
      alert('Could not save jobs: ' + (err && err.message || 'Unknown error'));
    });
  }

  function editJob(id) {
    var job = id ? state.jobs.find(function (j) { return j.id === id; }) : null;
    var isNew = !job;
    var draft = normalize(job || { id: uid(), title: '', published: true, active: true, order: state.jobs.length + 1 }, 0);
    var body = document.getElementById('modal-body');
    var title = document.getElementById('modal-title');
    var sub = document.getElementById('modal-sub');
    var foot = document.getElementById('modal-foot');
    var overlay = document.getElementById('modal-overlay');
    if (!body || !overlay || !foot || !title) return;
    title.textContent = isNew ? 'Add job opening' : 'Edit job opening';
    if (sub) sub.textContent = 'This will be shown on the careers page when published.';
    body.innerHTML =
      '<div class="form-grid" style="display:grid;gap:12px">' +
        field('job-title','Job title', draft.title) +
        field('job-department','Department', draft.department) +
        field('job-type','Type', draft.type) +
        field('job-location','Location', draft.location) +
        field('job-experience','Experience', draft.experience) +
        area('job-summary','Summary', draft.summary) +
        area('job-responsibilities','Responsibilities (one per line)', draft.responsibilities.join('\n')) +
        area('job-requirements','Requirements (one per line)', draft.requirements.join('\n')) +
        field('job-email','Apply email', draft.applyEmail) +
        field('job-phone','Apply phone', draft.applyPhone) +
        field('job-order','Order', String(draft.order)) +
        '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="job-published"' + (draft.published ? ' checked' : '') + '> Published</label>' +
        '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="job-active"' + (draft.active ? ' checked' : '') + '> Active</label>' +
      '</div>';
    foot.innerHTML = '<button type="button" class="a-btn a-btn-light" id="job-cancel">Cancel</button><button type="button" class="a-btn a-btn-primary" id="job-save">Save job</button>';
    overlay.classList.add('open');
    function close() { overlay.classList.remove('open'); }
    var closeBtn = document.getElementById('modal-close');
    if (closeBtn) closeBtn.onclick = close;
    document.getElementById('job-cancel').onclick = close;
    document.getElementById('job-save').onclick = function () {
      draft.title = val('job-title');
      if (!draft.title) { alert('Job title is required.'); return; }
      draft.department = val('job-department');
      draft.type = val('job-type');
      draft.location = val('job-location');
      draft.experience = val('job-experience');
      draft.summary = val('job-summary');
      draft.responsibilities = lines('job-responsibilities');
      draft.requirements = lines('job-requirements');
      draft.applyEmail = val('job-email');
      draft.applyPhone = val('job-phone');
      draft.order = Number(val('job-order') || draft.order || 1);
      draft.published = !!document.getElementById('job-published').checked;
      draft.active = !!document.getElementById('job-active').checked;
      if (isNew) state.jobs.push(draft);
      else state.jobs = state.jobs.map(function (j) { return j.id === draft.id ? draft : j; });
      close();
      saveJobs();
    };
  }

  function field(id, label, value) {
    return '<label style="display:grid;gap:6px"><span>' + esc(label) + '</span><input id="' + id + '" class="input" value="' + esc(value) + '"></label>';
  }
  function area(id, label, value) {
    return '<label style="display:grid;gap:6px"><span>' + esc(label) + '</span><textarea id="' + id + '" class="input" rows="4">' + esc(value) + '</textarea></label>';
  }
  function val(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
  function lines(id) { return val(id).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }

  function toggleJob(id) {
    state.jobs = state.jobs.map(function (j) {
      if (j.id !== id) return j;
      var next = Object.assign({}, j);
      var on = next.published && next.active;
      next.published = !on; next.active = !on;
      return next;
    });
    saveJobs();
  }

  function confirmAction(message, onYes) {
    var body = document.getElementById('modal-body');
    var title = document.getElementById('modal-title');
    var sub = document.getElementById('modal-sub');
    var foot = document.getElementById('modal-foot');
    var overlay = document.getElementById('modal-overlay');
    if (!body || !overlay || !foot || !title) { if (window.confirm(message)) onYes(); return; }
    title.textContent = 'Confirm delete';
    if (sub) sub.textContent = '';
    body.innerHTML = '<p style="margin:0;color:#475569;line-height:1.7">' + esc(message) + '</p>';
    foot.innerHTML = '<button type="button" class="a-btn a-btn-light" id="job-confirm-cancel">Cancel</button><button type="button" class="a-btn a-btn-danger" id="job-confirm-yes">Delete</button>';
    overlay.classList.add('open');
    function close() { overlay.classList.remove('open'); }
    var closeBtn = document.getElementById('modal-close');
    if (closeBtn) closeBtn.onclick = close;
    document.getElementById('job-confirm-cancel').onclick = close;
    document.getElementById('job-confirm-yes').onclick = function () { close(); onYes(); };
  }

  function deleteJob(id) {
    confirmAction('Delete this job opening? This action cannot be undone.', function () {
      state.jobs = state.jobs.filter(function (j) { return j.id !== id; });
      saveJobs();
    });
  }

  function bind() {
    var add = document.getElementById('jobs-admin-add');
    var add2 = document.getElementById('careers-admin-add-btn');
    var refresh = document.getElementById('jobs-admin-refresh');
    if (add && !add.dataset.bound) { add.dataset.bound='1'; add.addEventListener('click', function () { editJob(null); }); }
    if (add2 && !add2.dataset.bound) { add2.dataset.bound='1'; add2.addEventListener('click', function () { editJob(null); }); }
    if (refresh && !refresh.dataset.bound) { refresh.dataset.bound='1'; refresh.addEventListener('click', function () { loadAll(true); }); }

    // Load when careers view is shown
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-view="careers"], #sidebar-careers-link') : null;
      if (t) setTimeout(function(){ loadAll(false); }, 120);
    });
  }

  function boot() {
    if (!document.getElementById('jobs-admin-panel')) { setTimeout(boot, 500); return; }
    bind();
    loadAll(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();