// Interaction layer: navigation, accordions, lender directory, gallery, forms.
import { LENDERS, LENDER_CATEGORIES, BUSINESS, FORM } from './content.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

function initChrome() {
  const header = document.getElementById('siteHeader');
  const toggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  const update = () => header?.classList.toggle('is-stuck', window.scrollY > 24);
  update();
  window.addEventListener('scroll', update, { passive: true });

  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    toggle?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (mobileNav) mobileNav.inert = !open;
  };
  toggle?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  mobileNav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) setMenu(false);
  });
}

function initAccordions() {
  document.querySelectorAll('.accordion__trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.accordion__item');
      const open = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(!open));
      item?.classList.toggle('is-open', !open);
    });
  });
}

function darken(hex, factor = 0.68) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return '#14243a';
  return `#${[0, 2, 4].map((index) => Math.round(parseInt(clean.slice(index, index + 2), 16) * factor)
    .toString(16).padStart(2, '0')).join('')}`;
}

const LENDER_PRODUCT_LABELS = {
  home: 'Home', lap: 'LAP', personal: 'Personal', business: 'Business',
  education: 'Education', plot: 'Plot', car: 'Car', vehicle: 'Vehicle',
  gold: 'Gold', transfer: 'Balance transfer', msme: 'MSME'
};

function lenderCard(lender, index) {
  const category = LENDER_CATEGORIES[lender.category] || lender.category;
  const productNames = lender.products.map((slug) => LENDER_PRODUCT_LABELS[slug] || slug);
  const search = [lender.name, category, ...lender.benefits, ...productNames].join(' ').toLowerCase();
  const preview = productNames.slice(0, 3).map((name) => `<span>${escape(name)}</span>`).join('')
    + (productNames.length > 3 ? `<span class="lender-card__more-tag">+${productNames.length - 3}</span>` : '');
  const facts = [
    ['Interest rate', lender.rate],
    ['Tenure', lender.tenure],
    ['Loan amount', lender.amount],
    ['Processing / charges', lender.fee],
    ...(lender.emi ? [['Indicative EMI / ₹1L', lender.emi]] : [])
  ].map(([label, value]) => `<div class="lender-card__fact"><small>${escape(label)}</small><b>${escape(value)}</b></div>`).join('');
  const benefits = lender.benefits.map((b) => `<li>${escape(b)}</li>`).join('');
  const tags = productNames.map((name) => `<span>${escape(name)}</span>`).join('');
  const detailsId = `lender-details-${index}`;
  const logo = lender.logo
    ? `<span class="lender-card__logo" data-initials="${escape(lender.initials)}" data-color="${escape(darken(lender.color))}"><img src="${escape(lender.logo)}" alt="${escape(lender.name)} logo" loading="lazy" decoding="async" /></span>`
    : `<span class="lender-card__logo lender-card__logo--mark" style="background:${darken(lender.color)}" aria-hidden="true">${escape(lender.initials)}</span>`;
  return `<article class="lender-card" data-category="${escape(lender.category)}" data-search="${escape(search)}">
    <div class="lender-card__row">
      <div class="lender-card__main">
        ${logo}
        <div class="lender-card__title">
          <h3>${escape(lender.name)}</h3>
          <span class="lender-card__badge lender-card__badge--${escape(lender.category)}">${escape(category)}</span>
          ${preview ? `<div class="lender-card__preview" aria-label="Loan types">${preview}</div>` : ''}
        </div>
      </div>
      <div class="lender-card__meta">
        <span class="lender-card__meta-item"><small>Interest</small><b>${escape(lender.rate)}</b></span>
        <span class="lender-card__meta-item"><small>Tenure</small><b>${escape(lender.tenure)}</b></span>
      </div>
      <div class="lender-card__actions">
        <button class="lender-card__details-btn" type="button" aria-expanded="false" aria-controls="${detailsId}">
          <span class="lender-card__details-label">Details</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <a class="lender-card__cta" href="contact.html#enquiry" aria-label="Check options with ${escape(lender.name)}">Check options <span aria-hidden="true">→</span></a>
      </div>
    </div>
    <div class="lender-card__details" id="${detailsId}" hidden>
      <div class="lender-card__facts">${facts}</div>
      ${benefits ? `<ul class="lender-card__benefits">${benefits}</ul>` : ''}
      ${tags ? `<div class="lender-card__tags" aria-label="Products">${tags}</div>` : ''}
      <p class="lender-card__note">Eligibility, rates and charges vary by lender, profile and product. Final terms are subject to lender assessment.</p>
    </div>
  </article>`;
}

function initDirectory() {
  document.querySelectorAll('[data-directory]').forEach((root) => {
    const grid = root.querySelector('[data-lender-grid]');
    if (!grid) return;
    grid.innerHTML = LENDERS.map(lenderCard).join('');
    const cards = [...grid.querySelectorAll('.lender-card')];
    grid.querySelectorAll('.lender-card__logo img').forEach((img) => {
      img.addEventListener('error', () => {
        const wrap = img.closest('.lender-card__logo');
        if (!wrap) return;
        wrap.classList.add('lender-card__logo--mark');
        wrap.setAttribute('aria-hidden', 'true');
        wrap.style.background = wrap.dataset.color || '#14243a';
        wrap.textContent = wrap.dataset.initials || '';
      }, { once: true });
    });
    grid.querySelectorAll('.lender-card__details-btn').forEach((button) => {
      button.addEventListener('click', () => {
        const card = button.closest('.lender-card');
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        const expanded = card.classList.toggle('is-open');
        button.setAttribute('aria-expanded', String(expanded));
        button.querySelector('.lender-card__details-label').textContent = expanded ? 'Hide details' : 'Details';
        if (panel) panel.hidden = !expanded;
      });
    });
    const search = root.querySelector('.lender-search');
    const tabs = [...root.querySelectorAll('.filter-tab')];
    const more = root.querySelector('[data-lender-more]');
    const empty = root.querySelector('[data-lender-empty]');
    const count = root.querySelector('[data-lender-count]');
    if (count) count.setAttribute('aria-live', 'polite');
    if (empty) empty.setAttribute('role', 'status');
    let filter = 'all';
    let visible = 9;

    const apply = () => {
      const term = (search?.value || '').trim().toLowerCase();
      const eligibleCards = cards.filter((card) => {
        const matchesFilter = filter === 'all' || card.dataset.category === filter;
        const matchesSearch = !term || card.dataset.search.includes(term);
        return matchesFilter && matchesSearch;
      });
      const shown = Math.min(visible, eligibleCards.length);
      cards.forEach((card) => { card.hidden = !eligibleCards.slice(0, shown).includes(card); });
      if (count) count.textContent = `Showing ${shown} of ${eligibleCards.length} lenders`;
      if (empty) empty.hidden = shown !== 0;
      if (more) more.hidden = shown >= eligibleCards.length;
    };

    tabs.forEach((tab) => tab.addEventListener('click', () => {
      filter = tab.dataset.filter || 'all';
      visible = 9;
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      apply();
    }));
    search?.addEventListener('input', () => { visible = 9; apply(); });
    more?.addEventListener('click', () => { visible += 9; apply(); });
    apply();
  });
}

// Turnstile is optional: it is used only when a real site key is supplied by
// the deployment. No key is bundled with this frontend, so default runs make
// no external verification request.
const TURNSTILE_SITE_KEY = String(
  window.AS_TURNSTILE_SITE_KEY ||
  (document.querySelector('meta[name="turnstile-site-key"]') || {}).content ||
  ''
).trim();
let turnstileScriptPromise = null;

function ensureTurnstileScript() {
  if (!TURNSTILE_SITE_KEY) return Promise.resolve(false);
  if (window.turnstile) return Promise.resolve(true);
  if (turnstileScriptPromise) return turnstileScriptPromise;
  turnstileScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
  return turnstileScriptPromise;
}

function mountTurnstile(form) {
  if (!TURNSTILE_SITE_KEY) return;
  let wrap = form.querySelector('.turnstile-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'turnstile-wrap';
    const submit = form.querySelector('button[type="submit"]');
    (submit ? submit.parentElement : form).insertBefore(wrap, submit || null);
  }
  if (wrap.dataset.widgetId) return;
  ensureTurnstileScript().then((loaded) => {
    if (!loaded || !window.turnstile || wrap.dataset.widgetId) return;
    try {
      wrap.dataset.widgetId = String(window.turnstile.render(wrap, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'light'
      }));
    } catch (error) {
      // The form still reports the backend's real error if verification fails.
    }
  });
}

function turnstileToken(form) {
  if (!TURNSTILE_SITE_KEY || !window.turnstile) return '';
  const wrap = form.querySelector('.turnstile-wrap');
  const widgetId = wrap && wrap.dataset.widgetId;
  if (!widgetId) return '';
  try {
    return window.turnstile.getResponse(widgetId) || '';
  } catch (error) {
    return '';
  }
}

function resetTurnstile(form) {
  if (!TURNSTILE_SITE_KEY || !window.turnstile) return;
  const wrap = form.querySelector('.turnstile-wrap');
  const widgetId = wrap && wrap.dataset.widgetId;
  if (!widgetId) return;
  try {
    window.turnstile.reset(widgetId);
  } catch (error) {
    // Nothing to reset if the widget has already expired.
  }
}

function cleanEnquiryValue(value, maxLength) {
  return String(value ?? '')
    .replace(FORM.validation.controlCharacterPattern, '')
    .trim()
    .slice(0, maxLength);
}

function enquiryFieldError(control, formsIndex) {
  const container = control.closest('.field, .checkbox');
  if (!container) return null;
  let error = Array.from(container.children).find((child) => child.classList.contains('field-error'));
  if (!error) {
    error = document.createElement('small');
    error.className = 'field-error';
    error.setAttribute('aria-live', 'polite');
    container.appendChild(error);
  }
  error.id = `enquiry-${formsIndex}-${control.name}-error`;
  const describedBy = (control.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
  if (!describedBy.includes(error.id)) {
    describedBy.push(error.id);
    control.setAttribute('aria-describedby', describedBy.join(' '));
  }
  return error;
}

function enquiryFieldMessage(control) {
  const rules = FORM.validation;
  const isChecked = control.type === 'checkbox' ? control.checked : false;
  const value = control.type === 'checkbox' ? isChecked : String(control.value ?? '');
  switch (control.name) {
    case 'name':
      return cleanEnquiryValue(value, rules.name.maxLength).length < rules.name.minLength ? rules.name.message : '';
    case 'phone': {
      const digits = String(value).replace(rules.phone.digitsOnlyPattern, '');
      return digits && rules.phone.pattern.test(digits) ? '' : rules.phone.message;
    }
    case 'email': {
      const email = cleanEnquiryValue(value, rules.email.maxLength);
      return email && !rules.email.pattern.test(email) ? rules.email.message : '';
    }
    case 'amount': {
      const amount = cleanEnquiryValue(value, rules.amount.maxLength);
      return amount && !rules.amount.pattern.test(amount) ? rules.amount.message : '';
    }
    case 'consent':
      return isChecked ? '' : rules.consent.message;
    default:
      return '';
  }
}

function initForms() {
  document.querySelectorAll('form[data-enquiry]').forEach((form, formIndex) => {
    // Validation is handled here so errors match the backend rules and appear
    // in the same place on both enquiry forms. Native bubbles are a fallback
    // only when JavaScript does not load.
    form.noValidate = true;
    mountTurnstile(form);

    const status = form.querySelector('[data-form-status]');
    const button = form.querySelector('button[type="submit"]');
    const fields = Array.from(form.querySelectorAll('[name]')).filter((control) => control.name !== 'website');
    const errorNodes = new Map(fields.map((control) => [control, enquiryFieldError(control, formIndex)]));

    const clearStatus = () => {
      if (!status) return;
      status.textContent = '';
      status.hidden = true;
      delete status.dataset.state;
    };
    const setStatus = (message, state = 'info') => {
      if (!status) return;
      status.textContent = message;
      status.dataset.state = state;
      status.hidden = false;
    };
    const setFieldError = (control, message) => {
      const error = errorNodes.get(control);
      const container = control.closest('.field, .checkbox');
      if (error) {
        error.textContent = message;
        error.hidden = !message;
      }
      if (message) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
      if (container) container.classList.toggle('has-error', !!message);
      return !!message;
    };
    const clearErrors = () => fields.forEach((control) => setFieldError(control, ''));

    fields.forEach((control) => {
      ['input', 'change', 'blur'].forEach((type) => {
        control.addEventListener(type, () => {
          if (control.getAttribute('aria-invalid') === 'true') setFieldError(control, enquiryFieldMessage(control));
        });
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      if (data.get('website')) return; // honeypot: discard silently, report nothing

      clearStatus();
      let firstInvalid = null;
      fields.forEach((control) => {
        const invalid = setFieldError(control, enquiryFieldMessage(control));
        if (invalid && !firstInvalid) firstInvalid = control;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const token = turnstileToken(form);
      if (TURNSTILE_SITE_KEY && !token) {
        setStatus('Please complete the verification check and try again.', 'error');
        const wrap = form.querySelector('.turnstile-wrap');
        if (wrap && typeof wrap.scrollIntoView === 'function') wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const rules = FORM.validation;
      const get = (name) => (form.elements[name] ? form.elements[name].value : '');
      const payload = {
        name: cleanEnquiryValue(get('name'), rules.name.maxLength),
        phone: String(get('phone') || '').replace(rules.phone.digitsOnlyPattern, '').slice(0, rules.phone.maxLength),
        email: cleanEnquiryValue(get('email'), rules.email.maxLength),
        product: cleanEnquiryValue(get('product'), rules.product.maxLength) || rules.product.fallback,
        amount: cleanEnquiryValue(get('amount'), rules.amount.maxLength) || 'Not sure yet',
        employment: cleanEnquiryValue(get('employment'), rules.employment.maxLength),
        city: cleanEnquiryValue(get('city'), rules.city.maxLength) || 'Hyderabad',
        message: cleanEnquiryValue(get('message'), rules.message.maxLength),
        consent: true,
        source: 'Premium website',
        website: '',
        turnstileToken: token,
        submissionId: 'SUB-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 10).toUpperCase()
      };

      if (button) button.disabled = true;
      setStatus('Sending your enquiry…');
      try {
        const response = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.ok || !result.id) {
          throw new Error(result.error || 'Enquiry could not be recorded.');
        }
        form.reset();
        clearErrors();
        resetTurnstile(form);
        setStatus(`Thank you. Your enquiry has been recorded (${result.id}). An advisor will contact you during ${BUSINESS.hours}.`, 'success');
      } catch (error) {
        setStatus(`${error.message || 'Our enquiry service is unavailable.'} Please call ${BUSINESS.phoneDisplay} or message us on WhatsApp — we have not recorded this submission.`, 'error');
      } finally {
        if (button) button.disabled = false;
      }
    });
  });
}

function initPageTransitions() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) return;
    document.body.classList.add('page-leaving');
    setTimeout(() => { window.location.href = url.href; }, 150);
  });
  window.addEventListener('pageshow', () => document.body.classList.remove('page-leaving'));
}

export function initUI() {
  initChrome();
  initAccordions();
  initDirectory();
  initForms();
  initPageTransitions();
}
