import { LENDERS } from './assets/js/content.js';
  const mount = document.getElementById('partnerLenderLogos');
  if (mount) {
    const items = (LENDERS || []).filter(l => l && (typeof l.logo === 'string' ? l.logo : (l.logo && l.logo.src))).slice(0, 18);
    const row = items.map((l) => {
      const src = typeof l.logo === 'string' ? l.logo : (l.logo && l.logo.src) || '';
      const name = String(l.name || 'Lender').replace(/"/g, '&quot;');
      return `<div class="logo-marquee__item" title="${name}"><img src="${src}" alt="${name} logo" loading="lazy" decoding="async" width="120" height="48"></div>`;
    }).join('');
    mount.innerHTML = row + row;
  }
  const modal = document.getElementById('partnerEnrollModal');
  const openBtn = document.getElementById('openPartnerEnroll');
  const closeBtn = document.getElementById('closePartnerEnroll');
  const openers = [openBtn, ...document.querySelectorAll('[data-open-partner-enroll]')].filter(Boolean);
  const openModal = () => { if (!modal) return; modal.classList.add('is-open'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; };
  const closeModal = () => { if (!modal) return; modal.classList.remove('is-open'); modal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; };
  openers.forEach((b) => b.addEventListener('click', openModal));
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  const form = document.getElementById('partnerEnrollForm');
  const status = document.getElementById('partnerEnrollStatus');
  if (form) {
    let submissionId = '';
    const newSubmissionId = () => 'PART-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 10).toUpperCase();
    submissionId = newSubmissionId();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      const phone = String(fd.get('phone') || '').trim();
      const city = String(fd.get('city') || '').trim();
      const product = String(fd.get('product') || '').trim();
      const message = String(fd.get('message') || '').trim();
      const consent = fd.get('consent') === 'on';
      if (!name || name.length < 2) { status.textContent = 'Please enter your full name.'; return; }
      if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, ''))) { status.textContent = 'Please enter a valid 10-digit mobile number.'; return; }
      if (!product) { status.textContent = 'Please select a partner type.'; return; }
      if (!consent) { status.textContent = 'Please accept the consent to continue.'; return; }
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      status.textContent = 'Submitting...';
      try {
        const res = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enquiryType: 'partner', name, phone, email: '', city, product, message, consent: true, source: 'Partner enrollment', submissionId }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not submit right now.');
        status.textContent = data.duplicate ? 'We already received your request. Our team will contact you soon.' : 'Thank you! Your partnership request has been received. Our team will contact you soon.';
        form.reset(); submissionId = newSubmissionId();
      } catch (err) { status.textContent = err && err.message ? err.message : 'Could not submit right now. Please call or WhatsApp us.'; }
      finally { if (btn) btn.disabled = false; }
    });
  }
