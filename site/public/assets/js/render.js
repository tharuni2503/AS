// Renders factual content into page-specific mounts using content.js.
import {
  PRODUCTS, SPECIAL_PROFILES, PROFILE_DISCLAIMER, LENDERS, LENDER_CATEGORIES,
  TESTIMONIALS, FAQS, GUIDES, IMAGES, HOME_LOAN_IMAGES, DOCUMENTS, FORM,
  ABOUT, BUSINESS, LEGAL, IMAGE_SIZES
} from './content.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

const img = (file, alt, extra = '') => {
  const small = file.replace('-1200.jpg', '-800.jpg');
  const webp = file.replace(/\.jpg$/, '.webp');
  const smallWebp = small.replace(/\.jpg$/, '.webp');
  const size = IMAGE_SIZES[file] || [1200, 800];
  const sizes = '(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw';
  return `<picture>
    <source type="image/webp" srcset="assets/img/${smallWebp} 800w, assets/img/${webp} 1200w" sizes="${sizes}" />
    <img src="assets/img/${file}" srcset="assets/img/${small} 800w, assets/img/${file} 1200w" sizes="${sizes}" alt="${escape(alt)}" width="${size[0]}" height="${size[1]}" loading="lazy" decoding="async" ${extra} />
  </picture>`;
};

function productCard(product, index) {
  return `<article class="product-card" data-reveal style="--reveal-delay:${(index % 4) * 80}ms">
    <div class="product-card__media">${img(IMAGES.products[product.slug] || 'home-loans-1200.jpg', product.title)}</div>
    <div class="product-card__body">
      <span class="product-card__tag">${escape(product.tag)}</span>
      <h3 class="product-card__title">${escape(product.title)}</h3>
      <ul class="product-card__list">${product.bullets.slice(0, 3).map((b) => `<li>${escape(b)}</li>`).join('')}</ul>
      <a class="product-card__link" href="loan-detail.html?product=${product.slug}">Explore ${escape(product.shortTitle)} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 12 14 0m-6-6 6 6-6 6"/></svg></a>
    </div>
  </article>`;
}

function homeLoanCard(product) {
  const visual = HOME_LOAN_IMAGES[product.slug] || HOME_LOAN_IMAGES['home-loans'];
  return `<article class="loan-card loan-card--compact">
    <a class="loan-card__media" href="loan-detail.html?product=${product.slug}" aria-label="Explore ${escape(product.title)}">
      <picture><source type="image/webp" srcset="assets/img/original/${visual.file.replace(/\.jpg$/, '.webp')}" /><img src="assets/img/original/${visual.file}" alt="${escape(visual.alt)}" width="${visual.width}" height="${visual.height}" loading="lazy" decoding="async" /></picture>
    </a>
    <div class="loan-card__body">
      <span class="loan-card__tag">${escape(product.tag)}</span>
      <h3 class="loan-card__title">${escape(product.title)}</h3>
      <p class="loan-card__summary">${escape(product.description || product.bestFor)}</p>
      <div class="loan-card__foot">
        <a class="loan-card__link" href="loan-detail.html?product=${product.slug}" aria-label="Explore ${escape(product.title)}">Explore loan <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </article>`;
}

function guideCard(guide, index) {
  const file = IMAGES.guides[guide.slug] || 'guide-documents-commonly-needed-for-a-home-loan-1200.jpg';
  return `<article class="guide-card" data-reveal style="--reveal-delay:${(index % 3) * 90}ms">
    <div class="guide-card__media">${img(file, guide.title)}</div>
    <div class="guide-card__body">
      <div class="guide-card__meta"><span>${escape(guide.category)}</span><span>${escape(guide.readTime)}</span></div>
      <h3 class="guide-card__title">${escape(guide.title)}</h3>
      <p class="guide-card__excerpt">${escape(guide.excerpt)}</p>
      <a class="guide-card__link" href="guide.html?guide=${guide.slug}">Read guide →</a>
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
  return `<article class="quote-card" data-deck-card data-index="${index}" aria-label="${index + 1} of ${total}" aria-hidden="false">
    <span class="quote-card__mark" aria-hidden="true">“</span>
    <blockquote>${escape(testimonial.quote.replace(/^“|”$/g, ''))}</blockquote>
    <div class="quote-card__foot"><span class="quote-card__avatar" aria-hidden="true">${escape(initials)}</span><div><span class="quote-card__name">${escape(testimonial.name)}</span><span class="quote-card__source">${escape(testimonial.product)} · ${escape(testimonial.source)}</span></div></div>
  </article>`;
}

function testimonialDeck() {
  const total = TESTIMONIALS.length;
  const cards = TESTIMONIALS.map((item, index) => quoteCard(item, index, total)).join('');
  return `<div class="testimonial-deck" data-testimonial-deck aria-roledescription="carousel" aria-label="Customer testimonials">
    <div class="testimonial-deck__stage">${cards}</div>
    <div class="testimonial-deck__foot">
      <span class="testimonial-deck__count" data-deck-count aria-live="polite">01 / ${String(total).padStart(2, '0')}</span>
      <div class="testimonial-deck__controls">
        <button class="deck-btn" type="button" data-deck-prev aria-label="Previous testimonial">←</button>
        <button class="deck-btn" type="button" data-deck-next aria-label="Next testimonial">→</button>
      </div>
    </div>
  </div>`;
}

function profilePills() {
  return SPECIAL_PROFILES.map((item) => `<span class="profile-pill">${escape(item.name)}</span>`).join('');
}

function mount(id, html) {
  const node = document.getElementById(id);
  if (node) node.innerHTML = html;
}

function initHome() {
  mount('homeLoans', PRODUCTS.map(homeLoanCard).join(''));
  mount('homeProducts', PRODUCTS.map(productCard).join(''));
  mount('homeProfiles', profilePills());
  mount('homeTestimonials', testimonialDeck());
  mount('homeFaqs', FAQS.filter((faq) => faq.source === 'index.html').map(faqItem).join(''));
  mount('homeGuides', GUIDES.slice(0, 3).map(guideCard).join(''));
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
}

function initLenders() {
  Object.entries(LENDER_CATEGORIES).forEach(([key, label]) => {
    const node = document.getElementById(`lenderLabel-${key}`);
    if (node) node.textContent = label;
  });
  const total = document.getElementById('lenderTotal');
  if (total) total.textContent = LENDERS.length;
  const counts = { all: LENDERS.length, psu: 0, private: 0, nbfc: 0 };
  LENDERS.forEach((l) => { counts[l.category] = (counts[l.category] || 0) + 1; });
  Object.entries(counts).forEach(([key, value]) => {
    const node = document.getElementById(`lenderCount-${key}`);
    if (node) node.textContent = String(value);
  });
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
  const consent = document.getElementById('contactConsentText');
  if (consent) consent.textContent = FORM.consentText;
  const hint = document.getElementById('contactPhoneHint');
  if (hint) hint.textContent = FORM.phoneHint;
  const faqMount = document.querySelector('[data-contact-faqs]');
  if (faqMount) faqMount.innerHTML = FAQS.map(faqItem).join('');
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
  else if (page === 'contact') initContact();
  else if (page === 'about') initAbout();
  else if (page === 'privacy' || page === 'terms') initLegal();
}
