(function () {
  'use strict';
  var state = { csrf: '', items: [] };

  function esc(v){ return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function uid(){ return 'NTC-' + Math.random().toString(36).slice(2,8).toUpperCase(); }
  function req(path, options){
    var opts=options||{}; var method=String(opts.method||'GET').toUpperCase();
    var headers={accept:'application/json'}; if(opts.body!==undefined) headers['content-type']='application/json';
    if(state.csrf && method!=='GET' && method!=='HEAD') headers['x-csrf-token']=state.csrf;
    return fetch(path,{method:method,headers:headers,credentials:'same-origin',cache:'no-store',body:opts.body===undefined?undefined:JSON.stringify(opts.body)})
      .then(function(res){ return res.json().catch(function(){return null;}).then(function(payload){ if(!res.ok){ var e=new Error((payload&&payload.error)||('Request failed ('+res.status+')')); throw e; } return payload; }); });
  }
  function getCsrf(){ return req('api/admin/session-status').then(function(s){ state.csrf=(s&&s.csrfToken)||state.csrf||''; return s; }).catch(function(){ return null; }); }
  function toast(msg){ var host=document.getElementById('toast-host'); if(!host) return; var el=document.createElement('div'); el.className='a-toast'; el.textContent=msg; host.appendChild(el); setTimeout(function(){ el.remove(); },2600); }
  function setStatus(msg){ var el=document.getElementById('notice-admin-status'); if(el) el.textContent=msg||''; }
  function readFileAsDataUrl(file){ return new Promise(function(resolve,reject){ var r=new FileReader(); r.onload=function(){ resolve(String(r.result||'')); }; r.onerror=function(){ reject(new Error('Could not read image file.')); }; r.readAsDataURL(file); }); }
  function normalize(item, index){
    item=item&&typeof item==='object'?item:{};
    return { id:String(item.id||('NTC-'+(index+1))), enabled:!!item.enabled, title:String(item.title||''), message:String(item.message||''), image:String(item.image||''), buttonText:String(item.buttonText||''), buttonHref:String(item.buttonHref||''), showOnce:item.showOnce!==false, order:Number(item.order||(index+1)) };
  }

  function render(){
    var list=document.getElementById('notice-admin-list'); if(!list) return;
    var items=state.items.slice().sort(function(a,b){ return (a.order-b.order)||a.id.localeCompare(b.id); });
    var enabledCount = items.filter(function(i){return i.enabled;}).length;
    setStatus(items.length + ' popup' + (items.length===1?'':'s') + ' • ' + enabledCount + ' enabled');
    if(!items.length){
      list.innerHTML='<div style="padding:28px;border:1px dashed #d7deea;border-radius:16px;background:#f8fafc;text-align:center">' +
        '<div style="font-weight:700;color:#1d3e69;margin-bottom:6px">No popups yet</div>' +
        '<div class="muted" style="margin-bottom:14px">Create a homepage popup image or message for customers.</div>' +
        '<button type="button" class="a-btn a-btn-primary a-btn-sm" id="notice-empty-add">+ Add popup</button>' +
      '</div>';
      var add=document.getElementById('notice-empty-add'); if(add) add.addEventListener('click', function(){ edit(null); });
      return;
    }
    list.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px">' + items.map(function(item, idx){
      var status = item.enabled
        ? '<span style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:#ecfdf3;color:#166534;font-size:12px;font-weight:700"><span style="width:7px;height:7px;border-radius:50%;background:#22c55e"></span>Enabled</span>'
        : '<span style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:#f3f4f6;color:#6b7280;font-size:12px;font-weight:700"><span style="width:7px;height:7px;border-radius:50%;background:#9ca3af"></span>Disabled</span>';
      var kind = item.image ? 'Image popup' : 'Text popup';
      var title = item.title || (kind + ' ' + (idx+1));
      var meta = [];
      if(item.buttonHref) meta.push('Link: ' + item.buttonHref);
      meta.push(item.showOnce !== false ? 'Shows once per session' : 'Shows every visit');
      return '<div style="border:1px solid #e6e8ee;border-radius:18px;background:#fff;overflow:hidden;box-shadow:0 6px 18px rgba(15,23,42,.04)">' +
        '<div style="padding:14px 14px 0;display:flex;align-items:flex-start;justify-content:space-between;gap:10px">' +
          '<div style="min-width:0">' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px"><strong style="color:#172554;font-size:15px;line-height:1.3">'+esc(title)+'</strong></div>' +
            '<div class="muted" style="font-size:12px">'+esc(kind)+'</div>' +
          '</div>' +
          status +
        '</div>' +
        '<div style="padding:14px">' +
          (item.image
            ? '<div style="border-radius:14px;overflow:hidden;border:1px solid #eef2f7;background:#f8fafc;margin-bottom:12px"><img src="'+esc(item.image)+'" alt="" style="width:100%;height:180px;object-fit:contain;display:block;background:#f8fafc"></div>'
            : '<div style="border-radius:14px;border:1px dashed #d7deea;background:#f8fafc;margin-bottom:12px;padding:18px;min-height:120px;display:flex;align-items:center"><div><div style="font-weight:700;color:#1d3e69;margin-bottom:6px">'+esc(item.title||'Text popup')+'</div><div class="muted" style="line-height:1.7">'+esc(item.message||'No message')+'</div></div></div>') +
          (item.message && item.image ? '<div class="muted" style="font-size:13px;line-height:1.7;margin-bottom:10px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">'+esc(item.message)+'</div>' : '') +
          '<div style="display:grid;gap:6px;margin-bottom:14px">' +
            meta.map(function(m){ return '<div class="muted" style="font-size:12px;line-height:1.6;word-break:break-word">'+esc(m)+'</div>'; }).join('') +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:12px;border-top:1px solid #eef2f7">' +
            '<button type="button" class="a-btn a-btn-light a-btn-sm" data-notice-edit="'+esc(item.id)+'">Edit</button>' +
            '<button type="button" class="a-btn a-btn-light a-btn-sm" data-notice-toggle="'+esc(item.id)+'">'+(item.enabled?'Disable':'Enable')+'</button>' +
            '<button type="button" class="a-btn a-btn-danger a-btn-sm" data-notice-delete="'+esc(item.id)+'">Delete</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>';
    list.querySelectorAll('[data-notice-edit]').forEach(function(btn){ btn.addEventListener('click', function(){ edit(btn.getAttribute('data-notice-edit')); }); });
    list.querySelectorAll('[data-notice-toggle]').forEach(function(btn){ btn.addEventListener('click', function(){ toggle(btn.getAttribute('data-notice-toggle')); }); });
    list.querySelectorAll('[data-notice-delete]').forEach(function(btn){ btn.addEventListener('click', function(){ del(btn.getAttribute('data-notice-delete')); }); });
  }

  function load(){
    return getCsrf().then(function(){ return req('api/content?scope=admin'); })
      .then(function(data){
        var raw = data && data.notice;
        var items = Array.isArray(raw) ? raw : (raw && typeof raw==='object' ? [raw] : []);
        state.items = items.map(normalize);
        render();
      }).catch(function(err){ setStatus('Could not load popups: '+(err&&err.message||'error')); });
  }

  function save(){
    return getCsrf().then(function(){ return req('api/content/notice', { method:'PUT', body: state.items }); })
      .then(function(){ toast('Popups saved.'); render(); })
      .catch(function(err){ alert('Could not save popups: '+(err&&err.message||'error')); });
  }

  function edit(id){
    var item = id ? state.items.find(function(x){ return x.id===id; }) : null;
    var isNew = !item;
    var draft = normalize(item || { id: uid(), enabled:true, title:'', message:'', image:'', buttonText:'', buttonHref:'', showOnce:true, order: state.items.length+1 }, 0);
    var body=document.getElementById('modal-body'); var title=document.getElementById('modal-title'); var sub=document.getElementById('modal-sub'); var foot=document.getElementById('modal-foot'); var overlay=document.getElementById('modal-overlay');
    if(!body||!overlay||!foot||!title) return;
    title.textContent = isNew ? 'Add popup' : 'Edit popup';
    if(sub) sub.textContent = 'Image and/or text popup shown on the home page.';
    body.innerHTML =
      '<div style="display:grid;gap:12px">' +
        '<label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="ntc-enabled"'+(draft.enabled?' checked':'')+'> Enable popup</label>' +
        '<label style="display:grid;gap:6px"><span>Title (optional)</span><input id="ntc-title" class="input" value="'+esc(draft.title)+'"></label>' +
        '<label style="display:grid;gap:6px"><span>Message (optional)</span><textarea id="ntc-message" class="input" rows="4">'+esc(draft.message)+'</textarea></label>' +
        '<label style="display:grid;gap:6px"><span>Button text (optional)</span><input id="ntc-btn-text" class="input" value="'+esc(draft.buttonText)+'"></label>' +
        '<label style="display:grid;gap:6px"><span>Click/link URL (optional)</span><input id="ntc-btn-href" class="input" value="'+esc(draft.buttonHref)+'" placeholder="contact.html#enquiry"></label>' +
        '<label style="display:grid;gap:6px"><span>Image (optional)</span><input id="ntc-image" type="file" accept="image/png,image/jpeg,image/webp" class="input"></label>' +
        '<div id="ntc-image-preview">'+(draft.image?'<img src="'+esc(draft.image)+'" alt="" style="max-width:240px;width:100%;border-radius:12px;border:1px solid #e5e7eb;display:block">':'<span class="muted">No image</span>')+'</div>' +
        '<label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="ntc-showonce"'+(draft.showOnce?' checked':'')+'> Show once per browser session</label>' +
      '</div>';
    foot.innerHTML = '<button type="button" class="a-btn a-btn-light" id="ntc-cancel">Cancel</button><button type="button" class="a-btn a-btn-primary" id="ntc-save">Save popup</button>';
    overlay.classList.add('open');
    function close(){ overlay.classList.remove('open'); }
    var closeBtn=document.getElementById('modal-close'); if(closeBtn) closeBtn.onclick=close;
    document.getElementById('ntc-cancel').onclick=close;
    var imageData = draft.image || '';
    var fileInput=document.getElementById('ntc-image');
    fileInput.addEventListener('change', function(){ var f=fileInput.files&&fileInput.files[0]; if(!f) return; readFileAsDataUrl(f).then(function(img){ imageData=img; document.getElementById('ntc-image-preview').innerHTML='<img src="'+esc(img)+'" alt="" style="max-width:240px;width:100%;border-radius:12px;border:1px solid #e5e7eb;display:block">'; }); });
    document.getElementById('ntc-save').onclick=function(){
      draft.enabled = !!document.getElementById('ntc-enabled').checked;
      draft.title = (document.getElementById('ntc-title').value||'').trim();
      draft.message = (document.getElementById('ntc-message').value||'').trim();
      draft.buttonText = (document.getElementById('ntc-btn-text').value||'').trim();
      draft.buttonHref = (document.getElementById('ntc-btn-href').value||'').trim();
      draft.showOnce = !!document.getElementById('ntc-showonce').checked;
      draft.image = imageData;
      if(!draft.image && !draft.title && !draft.message){ alert('Add an image or some text.'); return; }
      if(isNew) state.items.push(draft); else state.items = state.items.map(function(x){ return x.id===draft.id ? draft : x; });
      close(); save();
    };
  }

  function toggle(id){ state.items = state.items.map(function(x){ if(x.id!==id) return x; return Object.assign({}, x, {enabled: !x.enabled}); }); save(); }
  function del(id){
    var body=document.getElementById('modal-body'); var title=document.getElementById('modal-title'); var sub=document.getElementById('modal-sub'); var foot=document.getElementById('modal-foot'); var overlay=document.getElementById('modal-overlay');
    if(!body||!overlay||!foot||!title){ if(window.confirm('Delete this popup?')){ state.items=state.items.filter(function(x){return x.id!==id;}); save(); } return; }
    title.textContent='Confirm delete'; if(sub) sub.textContent='';
    body.innerHTML='<p style="margin:0;color:#475569">Delete this popup? This action cannot be undone.</p>';
    foot.innerHTML='<button type="button" class="a-btn a-btn-light" id="ntc-cancel">Cancel</button><button type="button" class="a-btn a-btn-danger" id="ntc-del">Delete</button>';
    overlay.classList.add('open');
    function close(){ overlay.classList.remove('open'); }
    var closeBtn=document.getElementById('modal-close'); if(closeBtn) closeBtn.onclick=close;
    document.getElementById('ntc-cancel').onclick=close;
    document.getElementById('ntc-del').onclick=function(){ close(); state.items=state.items.filter(function(x){return x.id!==id;}); save(); };
  }

  function boot(){
    var add=document.getElementById('notice-admin-add');
    var refresh=document.getElementById('notice-admin-refresh');
    if(!add || !refresh){ setTimeout(boot, 500); return; }
    if(!add.dataset.bound){ add.dataset.bound='1'; add.addEventListener('click', function(){ edit(null); }); }
    if(!refresh.dataset.bound){ refresh.dataset.bound='1'; refresh.addEventListener('click', load); }
    document.addEventListener('click', function(e){ var t=e.target&&e.target.closest?e.target.closest('[data-view="notice"],#sidebar-notice-link'):null; if(t) setTimeout(load,120); });
    load();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();