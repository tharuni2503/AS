// Interaction layer: navigation, accordions, lender directory, gallery, forms.
import { LENDERS, LENDER_CATEGORIES, LENDER_PRODUCT_LABELS, BUSINESS, FORM } from './content.js';
import { darken } from './lender-view.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

// The header/footer are re-rendered when published content arrives late, which
// replaces their DOM. Keep listeners abortable so re-binding never stacks.
let chromeController = null;
let navController = null;

function initChrome() {
  chromeController?.abort();
  chromeController = new AbortController();
  const { signal } = chromeController;
  const header = document.getElementById('siteHeader');
  const toggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  const update = () => header?.classList.toggle('is-stuck', window.scrollY > 24);
  update();
  window.addEventListener('scroll', update, { passive: true, signal });

  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    toggle?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (mobileNav) mobileNav.inert = !open;
  };
  toggle?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')), { signal });
  mobileNav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false), { signal }));
  document.querySelector('[data-menu-close]')?.addEventListener('click', () => setMenu(false), { signal });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
  }, { signal });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) setMenu(false);
  }, { signal });
}

function initNavMenus() {
  navController?.abort();
  navController = new AbortController();
  const { signal } = navController;
  const groups = [...document.querySelectorAll('.nav__item--menu, .mobile-nav__group')];
  if (!groups.length) return;

  const control = (group) => group.querySelector(
    ':scope > .nav__toggle, :scope > .mobile-nav__row > .mobile-nav__toggle'
  );
  const menu = (group) => group.querySelector(':scope > .nav__menu, :scope > .mobile-nav__sub');
  const label = (group) => {
    const node = group.querySelector('.mobile-nav__label') || group.querySelector('.nav__link, .mobile-nav__row > a');
    return (node?.textContent || 'menu').trim();
  };

  const apply = (group, open) => {
    const button = control(group);
    const panel = menu(group);
    group.classList.toggle('is-open', open);
    if (button) {
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', `${open ? 'Close' : 'Open'} ${label(group)} menu`);
    }
    if (panel) panel.hidden = !open;
  };

  const closeOthers = (active) => groups.forEach((group) => {
    if (group !== active) apply(group, false);
  });

  groups.forEach((group) => {
    const button = control(group);
    button?.addEventListener('click', (event) => {
      event.stopPropagation();
      const open = button.getAttribute('aria-expanded') !== 'true';
      closeOthers(group);
      apply(group, open);
    }, { signal });

    if (group.classList.contains('nav__item--menu')) {
      group.addEventListener('mouseenter', () => {
        closeOthers(group);
        apply(group, true);
      }, { signal });
      group.addEventListener('mouseleave', () => apply(group, false), { signal });
      group.addEventListener('focusin', () => {
        closeOthers(group);
        apply(group, true);
      }, { signal });
    }

    group.addEventListener('focusout', (event) => {
      if (!group.contains(event.relatedTarget)) apply(group, false);
    }, { signal });
    group.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      apply(group, false);
      button?.focus();
    }, { signal });
    menu(group)?.addEventListener('click', () => apply(group, false), { signal });
  });

  document.addEventListener('click', (event) => {
    groups.forEach((group) => {
      if (!group.contains(event.target)) apply(group, false);
    });
  }, { signal });
}

function initShowMore() {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-show-more]').forEach((button) => {
    const target = document.getElementById(button.dataset.showMore);
    if (!target) return;
    const cards = [...target.querySelectorAll('.loan-card')];
    const pageSize = 4;
    if (cards.length <= pageSize) {
      button.hidden = true;
      return;
    }
    const label = button.querySelector('.show-more__label');
    let expanded = Boolean(reduce);

    const apply = () => {
      cards.forEach((card, index) => {
        card.hidden = !expanded && index >= pageSize;
      });
      button.hidden = expanded;
      button.setAttribute('aria-expanded', String(expanded));
      if (label) label.textContent = expanded
        ? 'Show fewer products'
        : `Show ${cards.length - pageSize} more products`;
      window.dispatchEvent(new Event('resize'));
    };

    button.addEventListener('click', () => {
      expanded = !expanded;
      apply();
    });
    apply();
  });
}

function initProfileRails() {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-profile-rail]').forEach((rail) => {
    const shell = rail.closest('.profile-rail');
    const prev = shell?.querySelector('[data-profile-prev]');
    const next = shell?.querySelector('[data-profile-next]');
    if (!shell || !prev || !next) return;

    const update = () => {
      const max = Math.max(0, rail.scrollWidth - rail.clientWidth);
      prev.disabled = rail.scrollLeft <= 2;
      next.disabled = rail.scrollLeft >= max - 2;
    };
    const scroll = (direction) => {
      rail.scrollBy({
        left: direction * Math.max(180, rail.clientWidth * 0.8),
        behavior: reduce ? 'auto' : 'smooth'
      });
    };

    prev.addEventListener('click', () => scroll(-1));
    next.addEventListener('click', () => scroll(1));
    rail.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
}

function initFooterGroups() {
  const groups = [...document.querySelectorAll('.site-footer__group')];
  if (!groups.length) return;
  const mobile = window.matchMedia('(max-width: 640px)');
  const apply = () => groups.forEach((group) => { group.open = !mobile.matches; });
  apply();
  mobile.addEventListener?.('change', apply);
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

function lenderCard(lender) {
  const category = LENDER_CATEGORIES[lender.category] || lender.category;
  const productNames = lender.products.map((slug) => LENDER_PRODUCT_LABELS[slug] || slug);
  const search = [lender.name, category, ...lender.benefits, ...productNames].join(' ').toLowerCase();
  const preview = productNames.slice(0, 3).map((name) => `<span>${escape(name)}</span>`).join('')
    + (productNames.length > 3 ? `<span class="lender-card__more-tag">+${productNames.length - 3}</span>` : '');
  const profileUrl = `lender-detail.html?lender=${encodeURIComponent(lender.slug)}`;
  const logo = lender.logo
    ? `<span class="lender-card__logo" data-initials="${escape(lender.initials)}" data-color="${escape(darken(lender.color))}"><img src="${escape(lender.logo)}" alt="${escape(lender.name)} logo" width="44" height="44" loading="lazy" decoding="async" /></span>`
    : `<span class="lender-card__logo lender-card__logo--mark" style="background:${darken(lender.color)}" aria-hidden="true">${escape(lender.initials)}</span>`;
  return `<article class="lender-card" data-category="${escape(lender.category)}" data-search="${escape(search)}" data-slug="${escape(lender.slug)}">
    <div class="lender-card__row">
      <div class="lender-card__main">
        ${logo}
        <div class="lender-card__title">
          <h3><a href="${profileUrl}">${escape(lender.name)}</a></h3>
          <span class="lender-card__badge lender-card__badge--${escape(lender.category)}">${escape(category)}</span>
          ${preview ? `<div class="lender-card__preview" aria-label="Loan types">${preview}</div>` : ''}
        </div>
      </div>
      <div class="lender-card__meta">
        <span class="lender-card__meta-item"><small>Interest</small><b>${escape(lender.rate)}</b></span>
        <span class="lender-card__meta-item"><small>Tenure</small><b>${escape(lender.tenure)}</b></span>
      </div>
      <div class="lender-card__actions">
        <a class="lender-card__details-btn" href="${profileUrl}" aria-label="View the ${escape(lender.name)} lender profile">
          <span class="lender-card__details-label">View profile</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 14 0m-6-6 6 6-6 6"/></svg>
        </a>
        <a class="lender-card__cta" href="contact.html#enquiry" aria-label="Check options with ${escape(lender.name)}">Check options <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </article>`;
}

// Published content can arrive after the first directory render. Rebuilding
// must replace, not stack, the filter/search listeners on the same controls.
const directoryControllers = new WeakMap();

function initDirectory() {
  document.querySelectorAll('[data-directory]').forEach((root) => {
    const grid = root.querySelector('[data-lender-grid]');
    if (!grid) return;
    directoryControllers.get(root)?.abort();
    const controller = new AbortController();
    directoryControllers.set(root, controller);
    const signal = controller.signal;
    grid.innerHTML = LENDERS.map(lenderCard).join('');
    const cards = [...grid.querySelectorAll('.lender-card')];
    // Filter counts must describe the same record set as the grid, including
    // when published content replaces the bundled 37 with 39 records.
    const categoryCounts = { all: cards.length };
    cards.forEach((card) => {
      const key = card.dataset.category;
      if (key) categoryCounts[key] = (categoryCounts[key] || 0) + 1;
    });
    Object.entries(categoryCounts).forEach(([key, value]) => {
      const node = root.querySelector(`#lenderCount-${key}`);
      if (node) node.textContent = String(value);
    });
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
    const search = root.querySelector('.lender-search');
    const tabs = [...root.querySelectorAll('.filter-tab')];
    const more = root.querySelector('[data-lender-more]');
    const empty = root.querySelector('[data-lender-empty]');
    const count = root.querySelector('[data-lender-count]');
    if (count) count.setAttribute('aria-live', 'polite');
    if (empty) empty.setAttribute('role', 'status');
    const isHome = document.body.dataset.page === 'home';
    const pageSize = isHome ? 4 : 9;
    const requestedFilter = new URLSearchParams(window.location.search).get('category');
    const validFilters = tabs.map((tab) => tab.dataset.filter);
    let filter = validFilters.includes(requestedFilter) ? requestedFilter : 'all';
    let visible = pageSize;
    let firstApply = true;
    tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.filter === filter)));
    const running = new WeakMap();
    const canSettle = isHome
      && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      && typeof Element.prototype.animate === 'function';

    const apply = () => {
      const term = (search?.value || '').trim().toLowerCase();
      const eligibleCards = cards.filter((card) => {
        const matchesFilter = filter === 'all' || card.dataset.category === filter;
        const matchesSearch = !term || card.dataset.search.includes(term);
        return matchesFilter && matchesSearch;
      });
      const shown = Math.min(visible, eligibleCards.length);
      const shownCards = eligibleCards.slice(0, shown);
      cards.forEach((card) => { card.hidden = !shownCards.includes(card); });
      if (canSettle && !firstApply) {
        shownCards.forEach((card, index) => {
          running.get(card)?.cancel();
          running.set(card, card.animate([
            { opacity: 0.4, transform: 'translateY(10px) scale(0.985)' },
            { opacity: 1, transform: 'none' }
          ], {
            duration: 420,
            delay: Math.min(index, 8) * 24,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
          }));
        });
      }
      firstApply = false;
      if (count) count.textContent = `Showing ${shown} of ${eligibleCards.length} matching records`;
      if (empty) empty.hidden = shown !== 0;
      if (more) more.hidden = shown >= eligibleCards.length;
    };

    tabs.forEach((tab) => tab.addEventListener('click', () => {
      filter = tab.dataset.filter || 'all';
      visible = pageSize;
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      apply();
    }, { signal }));
    search?.addEventListener('input', () => { visible = pageSize; apply(); }, { signal });
    more?.addEventListener('click', () => { visible += pageSize; apply(); }, { signal });
    apply();
  });
}

// Called by site.js when /api/content resolves after module boot. The chrome is
// rebuilt by renderChrome() at the same time, so its interaction handlers must
// be rebound; the directory must also be rebuilt from the published records.
export function refreshContent() {
  initChrome();
  initNavMenus();
  initFooterGroups();
  initDirectory();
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

function initTestimonialDeck() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const deck = document.querySelector('[data-testimonial-deck]');
  if (!deck) return;
  const cards = [...deck.querySelectorAll('[data-deck-card]')];
  if (!cards.length) return;

  let active = 0;
  let stageHeight = 0;
  const count = deck.querySelector('[data-deck-count]');
  const pad = (value) => String(value).padStart(2, '0');

  // Absolute cards need the stage to reserve the tallest quote. Measuring the
  // cards keeps long testimonials off the controls on narrow screens.
  const sizeStage = () => {
    const tallest = Math.ceil(cards.reduce((max, card) => Math.max(max, card.offsetHeight), 0));
    if (!tallest || tallest === stageHeight) return;
    stageHeight = tallest;
    deck.style.setProperty('--deck-stage-height', `${tallest}px`);
  };

  const render = () => {
    const total = cards.length;
    cards.forEach((card, index) => {
      let offset = index - active;
      if (offset > total / 2) offset -= total;
      if (offset < -total / 2) offset += total;
      const distance = Math.abs(offset);
      card.style.setProperty('--offset', offset);
      card.style.setProperty('--dist', distance);
      card.setAttribute('aria-hidden', String(distance > 0));
    });
    if (count) count.textContent = `${pad(active + 1)} / ${pad(total)}`;
  };

  // Place the first card before enabling transitions; otherwise the opening
  // slide briefly pushes the deck outside the viewport on small screens.
  cards.forEach((card) => { card.style.transition = 'none'; });
  deck.classList.add('is-ready');
  render();
  sizeStage();
  void deck.offsetWidth;
  cards.forEach((card) => { card.style.transition = ''; });

  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(sizeStage);
    cards.forEach((card) => observer.observe(card));
  } else {
    window.addEventListener('resize', sizeStage, { passive: true });
  }
  document.fonts?.ready?.then(sizeStage).catch(() => {});

  deck.querySelector('[data-deck-prev]')?.addEventListener('click', () => {
    active = (active - 1 + cards.length) % cards.length;
    render();
  });
  deck.querySelector('[data-deck-next]')?.addEventListener('click', () => {
    active = (active + 1) % cards.length;
    render();
  });
}

function initGallery() {
  const viewport = document.querySelector('[data-gallery-viewport]');
  if (!viewport) return;
  const track = viewport.querySelector('.gallery__track');
  const progress = document.querySelector('[data-gallery-progress]');
  if (!track) return;

  const update = () => {
    if (!progress) return;
    const max = Math.max(1, viewport.scrollWidth - viewport.clientWidth);
    progress.style.width = Math.max(12, Math.min(100, (viewport.scrollLeft / max) * 88 + 12)) + '%';
  };
  const step = () => {
    const card = track.querySelector('.gallery__card');
    const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 24;
    return card ? card.getBoundingClientRect().width + gap : viewport.clientWidth * 0.8;
  };

  viewport.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  document.querySelector('[data-gallery-prev]')?.addEventListener('click', () => {
    viewport.scrollBy({ left: -step(), behavior: 'smooth' });
  });
  document.querySelector('[data-gallery-next]')?.addEventListener('click', () => {
    viewport.scrollBy({ left: step(), behavior: 'smooth' });
  });
  update();
}

export function initUI() {
  initChrome();
  initNavMenus();
  initAccordions();
  initDirectory();
  initShowMore();
  initProfileRails();
  initFooterGroups();
  initForms();
  initPageTransitions();
  initTestimonialDeck();
  initGallery();
}
