// Renders factual content into page-specific mounts using content.js.
import {
  PRODUCTS, SPECIAL_PROFILES, PROFILE_DISCLAIMER, LENDERS, LENDER_CATEGORIES,
  TESTIMONIALS, FAQS, GUIDES, POSTS, IMAGES, HOME_LOAN_IMAGES,
  DOCUMENTS, FORM, ABOUT, BUSINESS, LEGAL, IMAGE_SIZES
} from './content.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

const ICON_MEDIA = '<span class="product-card__media-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M8 15h3"/></svg></span>';

// Published image overrides may be a bundled filename, a site asset path, or
// an uploaded data URI. Keep the original picture markup for bundled files and
// use a plain image for uploaded assets so paths are never double-prefixed.
function imageMarkup(file, alt, width, height, extra = '', sizes = '(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw') {
  const value = String(file || '').trim();
  if (!value || value === 'icon') return ICON_MEDIA;
  if (/^(data:image\/|https?:\/\/|\/|assets\/)/i.test(value)) {
    return `<img src="${escape(value)}" alt="${escape(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async" ${extra} />`;
  }
  const medium = value.replace('-1200.jpg', '-800.jpg');
  const small = value.replace('-1200.jpg', '-400.jpg');
  const webp = value.replace(/\.jpg$/, '.webp');
  const mediumWebp = medium.replace(/\.jpg$/, '.webp');
  const smallWebp = small.replace(/\.jpg$/, '.webp');
  return `<picture>
    <source type="image/webp" srcset="assets/img/${smallWebp} 400w, assets/img/${mediumWebp} 800w, assets/img/${webp} 1200w" sizes="${sizes}" />
    <img src="assets/img/${value}" srcset="assets/img/${small} 400w, assets/img/${medium} 800w, assets/img/${value} 1200w" sizes="${sizes}" alt="${escape(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async" ${extra} />
  </picture>`;
}

const img = (file, alt, extra = '', sizes) => {
  const value = String(file || '');
  const size = IMAGE_SIZES[value] || [1200, 800];
  return imageMarkup(value, alt, size[0], size[1], extra, sizes);
};

function productCard(product, index) {
  return `<article class="product-card" data-reveal style="--reveal-delay:${(index % 4) * 80}ms">
    <div class="product-card__media">${img(IMAGES.products[product.slug] || 'home-loans-1200.jpg', product.title, '', '(max-width: 700px) 27vw, (max-width: 1100px) 24vw, 16vw')}</div>
    <div class="product-card__body">
      <span class="product-card__tag">${escape(product.tag)}</span>
      <h3 class="product-card__title">${escape(product.title)}</h3>
      <ul class="product-card__list">${product.bullets.slice(0, 3).map((b) => `<li>${escape(b)}</li>`).join('')}</ul>
      <a class="product-card__link" href="loan-detail.html?product=${product.slug}">Explore ${escape(product.shortTitle)} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 12 14 0m-6-6 6 6-6 6"/></svg></a>
    </div>
  </article>`;
}

const SLOT_BY_SLUG = {
  'home-loans':'home-loan','mortgage-loans':'mortgage','personal-loans':'personal-loan','business-loans':'business-loan',
  'education-loans':'education-loan','plot-and-land-loans':'plot-loan','car-and-two-wheeler-loans':'car-loan','doctor-loans':'doctor-loan',
  'balance-transfer-and-top-up-loans':'balance-transfer','instant-loans':'instant-loan','gold-loans':'gold-loan','insurance':'insurance'
};
function publishedProductImage(product, slug) {
  const imgs = (IMAGES && IMAGES.products) || {};
  const slot = String(product && (product.imageSlot || product.slot) || '').trim() || SLOT_BY_SLUG[slug] || SLOT_BY_SLUG[product && product.slug] || '';
  const candidates = [slug, product && product.slug, product && product.id, slot].filter(Boolean);
  for (const k of candidates) {
    const v = String(imgs[k] || '').trim();
    if (v) return v;
  }
  return '';
}

function homeLoanCard(product) {
  const slug = product.slug || slugify(product.name || product.title || 'loan');
  const title = product.title || product.name || 'Loan';
  const description = product.description || product.desc || product.bestFor || '';
  const tag = product.tag || product.category || 'Loan product';
  const visual = HOME_LOAN_IMAGES[slug] || HOME_LOAN_IMAGES[product.slug] || HOME_LOAN_IMAGES['home-loans'] || {};
  const published = publishedProductImage(product, slug);
  const direct = String(product.image || '').trim();
  const visualSrc = String(visual.src || '').trim();
  const file = String(visual.file || '').trim();
  // Prefer admin-published image (data URL / uploaded asset / absolute URL) over static defaults.
  const publishedOverride = (published && (/^data:/i.test(published) || /^https?:\/\//i.test(published) || published.startsWith('assets/') || published.startsWith('/'))) ? published : '';
  let src = direct || publishedOverride || visualSrc || file;
  if (src && !/^(data:image\/|https?:\/\/|\/|assets\/)/i.test(src)) src = `assets/img/original/${src}`;
  const isData = /^data:/i.test(src);
  const webp = src && !isData ? src.replace(/\.jpe?g$/i, '.webp') : '';
  const media = src
    ? `<picture>${webp && webp !== src && !isData ? `<source type="image/webp" srcset="${escape(webp)}" />` : ''}<img src="${escape(src)}" alt="${escape(visual.alt || title)}" width="${visual.width || 1000}" height="${visual.height || 700}" loading="lazy" decoding="async" /></picture>`
    : ICON_MEDIA;
  return `<article class="loan-card loan-card--compact">
    <a class="loan-card__media" href="loan-detail.html?product=${encodeURIComponent(slug)}" aria-label="Explore ${escape(title)}">${media}</a>
    <div class="loan-card__body">
      <span class="loan-card__tag">${escape(tag)}</span>
      <h3 class="loan-card__title">${escape(title)}</h3>
      <p class="loan-card__summary">${escape(description)}</p>
      <div class="loan-card__foot">
        <a class="loan-card__link" href="loan-detail.html?product=${encodeURIComponent(slug)}" aria-label="Explore loan: ${escape(title)}">Explore loan <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </article>`;
}

function guideCard(guide, index) {
  const file = IMAGES.guides[guide.slug] || 'guide-documents-commonly-needed-for-a-home-loan-1200.jpg';
  return `<article class="guide-card" data-category="${escape(guide.category)}" data-reveal style="--reveal-delay:${(index % 3) * 90}ms">
    <div class="guide-card__media">${img(file, guide.title)}</div>
    <div class="guide-card__body">
      <div class="guide-card__meta"><span>${escape(guide.category)}</span><span>${escape(guide.readTime)}</span></div>
      <h3 class="guide-card__title">${escape(guide.title)}</h3>
      <p class="guide-card__excerpt">${escape(guide.excerpt)}</p>
      <a class="guide-card__link" href="guide.html?guide=${guide.slug}">Read guide →</a>
    </div>
  </article>`;
}

function postCard(post, index) {
  return `<article class="guide-card" data-reveal style="--reveal-delay:${(index % 3) * 90}ms">
    <div class="guide-card__body">
      <div class="guide-card__meta"><span>${escape(post.category || 'Insights')}</span><span>${escape(post.date)}</span></div>
      <h3 class="guide-card__title">${escape(post.title)}</h3>
      <p class="guide-card__excerpt">${escape(post.excerpt)}</p>
    </div>
  </article>`;
}

function faqItem(faq, index) {
  return `<div class="accordion__item" data-reveal style="--reveal-delay:${Math.min(index, 5) * 50}ms">
    <button class="accordion__trigger" type="button" aria-expanded="false" id="faq-trigger-${index}" aria-controls="faq-panel-${index}">${escape(faq.question)}<span class="accordion__icon" aria-hidden="true"></span></button>
    <div class="accordion__panel" id="faq-panel-${index}" role="region" aria-labelledby="faq-trigger-${index}"><div><p>${escape(faq.answer)}</p></div></div>
  </div>`;
}

function quoteCard(testimonial, index, total) {
  const initials = testimonial.name.split(' ').map((part) => part[0]).slice(0, 2).join('');
  const rating = Math.max(0, Math.min(5, Math.round(Number(testimonial.rating) || 0)));
  const stars = rating ? '<div class="quote-card__stars" aria-label="' + rating + ' out of 5 stars">' + '\u2605'.repeat(rating) + '<span class="quote-card__stars-off">' + '\u2605'.repeat(5 - rating) + '</span></div>' : '';
  const source = [testimonial.product, testimonial.source].filter(Boolean).join(' \u00B7 ');
  return `<article class="quote-card" data-deck-card data-index="${index}" aria-label="${index + 1} of ${total}" aria-hidden="false">
    <span class="quote-card__mark" aria-hidden="true">\u201C</span>
    ${stars}
    <blockquote>${escape(testimonial.quote.replace(/^\u201C|\u201D$/g, ''))}</blockquote>
    <div class="quote-card__foot"><span class="quote-card__avatar" aria-hidden="true">${escape(initials)}</span><div><span class="quote-card__name">${escape(testimonial.name)}</span><span class="quote-card__source">${escape(source)}</span></div></div>
  </article>`;
}

function testimonialDeck() {
  const seen = new Set();
  const items = TESTIMONIALS.filter((item) => {
    if (!item || !item.quote) return false;
    if (item.published === false) return false;
    const key = (item.googleReviewId ? 'gid:' + item.googleReviewId : ('nq:' + String(item.name||'').toLowerCase().replace(/\s+/g,' ').trim() + '|' + String(item.quote||'').toLowerCase().replace(/\s+/g,' ').trim()));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const total = items.length;
  if (!total) return '<p class="muted">No testimonials published yet.</p>';
  const cards = items.map((item, index) => quoteCard(item, index, total)).join('');
  return `<div class="testimonial-deck" data-testimonial-deck aria-roledescription="carousel" aria-label="Customer testimonials">
    <div class="testimonial-deck__stage">${cards}</div>
    <div class="testimonial-deck__foot">
      <span class="testimonial-deck__count" data-deck-count aria-live="polite">01 / ${String(total).padStart(2, '0')}</span>
      <div class="testimonial-deck__controls">
        <button class="deck-btn" type="button" data-deck-prev aria-label="Previous testimonial">\u2190</button>
        <button class="deck-btn" type="button" data-deck-next aria-label="Next testimonial">\u2192</button>
      </div>
    </div>
  </div>`;
}

function profilePills(explode) {
  return SPECIAL_PROFILES.map((item, index) => {
    const cls = explode ? 'profile-pill explode-item' : 'profile-pill';
    const attrs = explode ? ` data-explode-item style="--i:${index}"` : '';
    return `<span class="${cls}"${attrs}>${escape(item.name)}</span>`;
  }).join('');
}

function observeReveals(node) {
  if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = node.querySelectorAll('[data-reveal]:not(.is-visible)');
  if (!targets.length) return;
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      io.unobserve(entry.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  targets.forEach((el) => io.observe(el));
}

function mount(id, html) {
  const node = document.getElementById(id);
  if (node) {
    node.innerHTML = html;
    // Re-observe dynamically added reveal elements if motion.js already ran.
    if (typeof IntersectionObserver !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const targets = node.querySelectorAll('[data-reveal]:not(.is-visible)');
      if (targets.length) {
        const io = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        targets.forEach((el) => io.observe(el));
      }
    }
  }
}

// Marketing headline for the wider lending network. The directory itself keeps
// reporting the real number of published records so a claim never contradicts
// the list beneath it.
const LENDER_MARKETING_COUNT = '100+';

function applyMarketingLenderCount(node) {
  if (!node) return;
  node.textContent = LENDER_MARKETING_COUNT;
  if (node.hasAttribute('data-count')) {
    node.setAttribute('data-count', '100');
    node.setAttribute('data-count-suffix', '+');
  }
}

function syncCounts() {
  applyMarketingLenderCount(document.getElementById('statsLenders'));
  ['heroLenderCount', 'heroLenderBadge', 'explodedLenderCount', 'explodedFallbackLenderCount'].forEach((id) => {
    applyMarketingLenderCount(document.getElementById(id));
  });
  const products = document.getElementById('statsProducts');
  if (products) {
    products.textContent = PRODUCTS.length + '+';
    products.setAttribute('data-count', String(PRODUCTS.length));
    products.setAttribute('data-count-suffix', '+');
  }
  // The directory owns its "Showing X of Y" text; do not overwrite it here.
  // initDirectory() sets the real page size and the filtered/total counts.
}

function initHome() {
  mount('homeLoans', PRODUCTS.map(homeLoanCard).join(''));
  mount('homeProducts', PRODUCTS.map(productCard).join(''));
  mount('homeProfiles', profilePills(true));
  mount('homeTestimonials', testimonialDeck());
  mount('homeFaqs', FAQS.filter((faq) => faq.source === 'index.html').map(faqItem).join(''));
  mount('homeGuides', GUIDES.slice(0, 3).map(guideCard).join(''));
  mount('homePosts', POSTS.slice(0, 3).map(postCard).join(''));
  const postsSection = document.getElementById('homePostsSection');
  if (postsSection) postsSection.hidden = POSTS.length === 0;
  syncCounts();
}

function initLoans() {
  mount('loansGrid', PRODUCTS.map(productCard).join(''));
  mount('loansProfiles', profilePills());
  mount('documentsGrid', DOCUMENTS.categories.map((group, index) => `<article class="card" data-reveal style="--reveal-delay:${index * 70}ms"><div class="card__body"><span class="tag">Document group</span><h3 class="card__title">${escape(group.title)}</h3><ul class="product-card__list">${group.items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul></div></article>`).join(''));
  mount('expectList', DOCUMENTS.initialDiscussion.steps.map((step, index) => `<li class="expect-step"><span class="expect-step__num" aria-hidden="true">0${index + 1}</span><div class="expect-step__copy"><h4 class="expect-step__title">${escape(step.title)}</h4><p class="expect-step__text">${escape(step.text)}</p></div></li>`).join(''));
  const discussion = document.getElementById('expectDisclaimer');
  if (discussion) discussion.textContent = DOCUMENTS.initialDiscussion.disclaimer;
  const disclaimer = document.getElementById('profileDisclaimer');
  if (disclaimer) disclaimer.textContent = PROFILE_DISCLAIMER;
}

function initGuides() {
  mount('guidesGrid', GUIDES.map(guideCard).join(''));
  const filters = document.getElementById('guideFilters');
  if (!filters) return;
  const cats = ['All', ...Array.from(new Set(GUIDES.map((g) => g.category).filter(Boolean)))];
  filters.innerHTML = cats.map((c, i) => `<button class="filter-tab${i === 0 ? ' is-active' : ''}" type="button" data-guide-filter="${escape(c)}" aria-pressed="${i === 0 ? 'true' : 'false'}">${escape(c)}</button>`).join('');
  const status = document.getElementById('guideFilterStatus');
  const updateStatus = (val) => { if (!status) return; const visible = document.querySelectorAll('#guidesGrid .guide-card:not([style*="display: none"])').length; status.textContent = `${visible} guide${visible === 1 ? '' : 's'} shown${val && val !== 'All' ? ` for ${val}` : ''}.`; };
  updateStatus('All');
  filters.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-guide-filter]');
    if (!btn) return;
    const val = btn.getAttribute('data-guide-filter');
    filters.querySelectorAll('[data-guide-filter]').forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('#guidesGrid .guide-card').forEach((card) => {
      const cat = card.getAttribute('data-category') || '';
      card.style.display = (val === 'All' || cat === val) ? '' : 'none';
    });
    updateStatus(val);
  });
}

function initLenders() {
  Object.entries(LENDER_CATEGORIES).forEach(([key, label]) => {
    const node = document.getElementById(`lenderLabel-${key}`);
    if (node) node.textContent = label;
  });
  const total = document.getElementById('lenderTotal');
  if (total) total.textContent = LENDER_MARKETING_COUNT;
  // Filter counts are derived from the rendered cards in initDirectory().
  syncCounts();
}

// Consent copy is plain text in content.js. Turn only the policy reference into
// a real link without allowing HTML from published content.
function setConsentText(element, text) {
  if (!element) return;
  const source = String(text || '');
  const marker = 'Privacy Policy';
  const at = source.indexOf(marker);
  if (at === -1) {
    element.textContent = source;
    return;
  }
  element.textContent = '';
  element.appendChild(document.createTextNode(source.slice(0, at)));
  const link = document.createElement('a');
  link.href = 'privacy-policy.html';
  link.textContent = marker;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  element.appendChild(link);
  element.appendChild(document.createTextNode(source.slice(at + marker.length)));
}

function initContact() {
  const fill = (id, options) => {
    const select = document.getElementById(id);
    if (!select) return;
    select.innerHTML = options.map((option) => `<option value="${escape(option)}">${escape(option)}</option>`).join('');
  };
  fill('contactProduct', FORM.product);
  fill('contactAmount', FORM.amount);
  fill('contactEmployment', FORM.employment);
  setConsentText(document.getElementById('contactConsentText'), FORM.consentText);
  const hint = document.getElementById('contactPhoneHint');
  if (hint) hint.textContent = FORM.phoneHint;
  const faqMount = document.querySelector('[data-contact-faqs]');
  if (faqMount) { faqMount.innerHTML = FAQS.map(faqItem).join(''); observeReveals(faqMount); }
  const lenderSlug = new URLSearchParams(window.location.search).get('lender');
  if (lenderSlug) {
    const lender = LENDERS.find((item) => item.slug === lenderSlug);
    const message = document.getElementById('contactMessage');
    if (lender && message && !message.value) {
      message.value = `I would like to discuss loan options with ${lender.name}.`;
    }
  }
}

function initAbout() {
  mount('aboutPromise', [ABOUT.mission, ABOUT.reach, ABOUT.promise, ABOUT.difference]
    .map((text, index) => `<article class="value-card" data-reveal style="--reveal-delay:${index * 70}ms"><span>0${index + 1}</span><h3>${['Mission', 'Reach', 'Promise', 'Difference'][index]}</h3><p>${escape(text)}</p></article>`).join(''));
}

function initLegal() {
  const anchor = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const mountLegal = (id, navId, sections) => {
    mount(id, sections.map((section) => `<section id="${anchor(section.title)}"><h2>${escape(section.title)}</h2><p>${escape(section.summary)}</p></section>`).join(''));
    mount(navId, sections.map((section) => `<a href="#${anchor(section.title)}">${escape(section.title)}</a>`).join(''));
  };
  mountLegal('privacySections', 'privacyNav', LEGAL.privacy.sections);
  mountLegal('termsSections', 'termsNav', LEGAL.terms.sections);
  const facilitator = document.getElementById('facilitatorDisclosure');
  if (facilitator) facilitator.textContent = LEGAL.terms.facilitatorDisclosure;
  const contact = document.getElementById('legalContact');
  if (contact) contact.textContent = `${BUSINESS.name}, ${BUSINESS.address} · ${BUSINESS.phoneDisplay} · ${BUSINESS.email}`;
}

export function renderContent() {
  const page = document.body.dataset.page;
  if (page === 'home') initHome();
  else if (page === 'loans') initLoans();
  else if (page === 'guides') initGuides();
  else if (page === 'lenders') initLenders();
  else if (page === 'exploded') syncCounts();
  else if (page === 'contact') initContact();
  else if (page === 'about') initAbout();
  else if (page === 'privacy' || page === 'terms') initLegal();
}
