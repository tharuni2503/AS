// Original shared chrome for the new site. Content comes from content.js only.
import { BUSINESS, LENDERS, LENDER_CATEGORIES, PRODUCTS } from './content.js';

const CALCULATOR_MENU = [
  { label: 'All calculators', href: 'calculators.html' },
  { label: 'EMI calculator', href: 'calculator.html?tool=emi' },
  { label: 'Affordability calculator', href: 'calculator.html?tool=affordability' },
  { label: 'Down payment calculator', href: 'calculator.html?tool=down-payment' },
  { label: 'Balance transfer calculator', href: 'calculator.html?tool=balance-transfer' }
];

const CARET = '<svg class="nav__caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

const NAV = [
  { label: 'Home', href: 'index.html', key: 'home' },
  {
    label: 'Loan products', href: 'loans.html', key: 'loans',
    menu: [
      { label: 'All loan products', href: 'loans.html' },
      ...PRODUCTS.map((product) => ({
        label: product.shortTitle, href: `loan-detail.html?product=${product.slug}`
      }))
    ]
  },
  {
    label: 'Lender directory', href: 'lenders.html', key: 'lenders',
    menu: [
      { label: 'All lenders', href: 'lenders.html' },
      ...Object.entries(LENDER_CATEGORIES).map(([key, label]) => ({
        label, href: `lenders.html?category=${key}`
      }))
    ]
  },
  { label: 'Calculators', href: 'calculators.html', key: 'calculators', menu: CALCULATOR_MENU },
  {
    label: 'Partners', href: 'partner.html', key: 'partner', matchKeys: ['partner', 'builder'],
    menu: [
      { label: 'DSA / Referral Partner', href: 'partner.html' },
      { label: 'Builder / Channel Partner', href: 'builder.html' }
    ]
  },
  { label: 'About', href: 'about.html', key: 'about' },
  { label: 'Careers', href: 'careers.html', key: 'careers' },
  { label: 'Contact', href: 'contact.html', key: 'contact' },
  { label: 'Admin', href: 'admin.html', key: 'admin' }
];

const LENDER_PRODUCT_LABELS = {
  home: 'Home', lap: 'LAP', personal: 'Personal', business: 'Business',
  education: 'Education', plot: 'Plot', car: 'Car', vehicle: 'Vehicle',
  gold: 'Gold', transfer: 'Balance transfer', msme: 'MSME'
};

const ICONS = {
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.24 8.24 0 0 1-1.27-4.38c0-4.56 3.71-8.26 8.27-8.26a8.2 8.2 0 0 1 8.26 8.26c0 4.56-3.7 8.24-8.27 8.24Zm4.53-6.17c-.25-.13-1.46-.72-1.69-.8-.23-.09-.4-.13-.56.13-.17.25-.65.8-.8.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-2-1.24a7.5 7.5 0 0 1-2.77-2.6c-.21-.36-.02-.55.16-.73.16-.16.36-.4.54-.6.18-.2.24-.34.36-.56.12-.23.06-.42-.03-.55-.08-.13-.56-1.36-.77-1.86-.2-.49-.4-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.43 1.03 2.6c.13.16 1.77 2.7 4.29 3.79.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.23-.16-.48-.29Z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 6 10 7 10-7"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2Z"/><path d="m19 17 .7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7L19 17Z"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'
};

function logo() {
  return `<a class="brand" href="index.html">
    <picture><source type="image/webp" srcset="assets/img/brand/logo-full.webp" /><img class="brand__logo" src="assets/img/brand/logo-full.png" alt="${BUSINESS.displayName}" width="907" height="231" /></picture>
  </a>`;
}

function ticker() {
  const items = LENDERS.map((lender) => {
    const parts = [lender.name, lender.rate];
    if (lender.tenure) parts.push(lender.tenure);
    if (lender.amount) parts.push(lender.amount);
    const products = lender.products.map((slug) => LENDER_PRODUCT_LABELS[slug] || slug).slice(0, 3);
    if (products.length) parts.push(`${products.join(', ')}${lender.products.length > 3 ? ' & more' : ''}`);
    return parts.join(' • ');
  });
  items.push('Rates, tenure & amounts are indicative* • Subject to lender policy & eligibility');
  const group = (hidden = false) => `<div class="ticker__group"${hidden ? ' aria-hidden="true"' : ''}>${items.map((item) => `<span class="ticker__item">${item}</span>`).join('')}</div>`;
  return `
  <div class="ticker" role="status" aria-label="Live lending rates and details">
    <span class="ticker__label">Live</span>
    <div class="ticker__viewport"><div class="ticker__track">${group()}${group(true)}</div></div>
  </div>`;
}

function header(page) {
  const menu = (items, id, className) => `<div class="${className}" id="${id}" hidden>${items.map((item) => `<a href="${item.href}">${item.label}</a>`).join('')}</div>`;

  const links = NAV.map((item, index) => {
    const hasMenu = Boolean(item.menu?.length);
    const endClass = index >= NAV.length - 3 ? ' nav__menu--end' : '';
    const isActive = page === item.key || (item.matchKeys || []).includes(page);
    return `<div class="nav__item${hasMenu ? ' nav__item--menu' : ''}">
      <a class="nav__link" href="${item.href}"${isActive ? ' aria-current="page"' : ''}>${item.label}</a>
      ${hasMenu ? `<button class="nav__toggle" type="button" aria-label="Open ${item.label} menu" aria-expanded="false" aria-controls="nav-menu-${item.key}">${CARET}</button>${menu(item.menu, `nav-menu-${item.key}`, `nav__menu${endClass}`)}` : ''}
    </div>`;
  }).join('');

  const mobile = NAV.map((item, index) => {
    const isActive = page === item.key || (item.matchKeys || []).includes(page);
    const current = isActive ? ' is-current' : '';
    const ariaCurrent = page === item.key ? ' aria-current="page"' : '';
    const number = `<span class="mobile-nav__index" aria-hidden="true">0${index + 1}</span>`;
    const label = `<span class="mobile-nav__label">${item.label}</span>`;
    if (!item.menu?.length) return `<a class="mobile-nav__link${current}" href="${item.href}"${ariaCurrent}>${number}${label}<span class="mobile-nav__go" aria-hidden="true">↗</span></a>`;
    return `<div class="mobile-nav__group${current}">
      <div class="mobile-nav__row">
        <a class="mobile-nav__link" href="${item.href}"${ariaCurrent}>${number}${label}</a>
        <button class="mobile-nav__toggle" type="button" aria-label="Open ${item.label} menu" aria-expanded="false" aria-controls="mobile-menu-${item.key}">${CARET}</button>
      </div>
      ${menu(item.menu, `mobile-menu-${item.key}`, 'mobile-nav__sub')}
    </div>`;
  }).join('');

  return `
  <div class="scroll-progress" aria-hidden="true"><span id="scrollProgress"></span></div>
  <div class="site-chrome">
    <header class="site-header" id="siteHeader">
      <div class="wrap wrap--wide site-header__inner">
        ${logo()}
        <nav class="nav" aria-label="Primary navigation">${links}</nav>
        <div class="header__actions">
          <a class="header__phone" href="${BUSINESS.phoneHref}" aria-label="Call ${BUSINESS.phoneDisplay}">${ICONS.phone}<span>${BUSINESS.phoneDisplay}</span></a>
          <a class="btn btn--gold btn--sm" href="contact.html#enquiry">Start conversation <span class="btn__arrow">→</span></a>
          <button class="menu-toggle" type="button" id="menuToggle" aria-label="Open menu" aria-expanded="false" aria-controls="mobileNav"><span></span><span></span><span></span></button>
        </div>
      </div>
    </header>
    ${ticker()}
  </div>
  <nav class="mobile-nav" id="mobileNav" aria-label="Mobile navigation" inert>
    <div class="mobile-nav__head"><span class="mobile-nav__eyebrow">Explore AS Financial</span><button class="mobile-nav__close" type="button" data-menu-close aria-label="Close menu">${ICONS.close}</button></div>
    <div class="mobile-nav__links">${mobile}</div>
    <div class="mobile-nav__foot">
      <a class="btn btn--gold" href="contact.html#enquiry">Talk to an advisor ${ICONS.arrow}</a>
      <a class="mobile-nav__phone" href="${BUSINESS.phoneHref}">${ICONS.phone}<span>${BUSINESS.phoneDisplay}</span></a>
    </div>
  </nav>
  <div class="page-veil" aria-hidden="true"></div>`;
}

function footer() {
  return `
  <footer class="site-footer">
    <div class="wrap wrap--wide">
      <div class="site-footer__grid">
        <div>
          ${logo()}
          <p class="site-footer__about">${BUSINESS.disclaimer}</p>
        </div>
        <details class="site-footer__group" open><summary><h3>Explore</h3></summary><ul>
          <li><a href="loans.html">Loan products</a></li><li><a href="lenders.html">Lender directory</a></li>
          <li><a href="calculators.html">Calculators</a></li><li><a href="partner.html">Partner with us</a></li><li><a href="exploded.html">How it connects</a></li>
        </ul></details>
        <details class="site-footer__group" open><summary><h3>Company</h3></summary><ul>
          <li><a href="about.html">About us</a></li><li><a href="careers.html">Careers</a></li><li><a href="contact.html">Contact</a></li>
          <li><a href="admin.html">Admin</a></li>
          <li><a href="privacy-policy.html">Privacy policy</a></li><li><a href="terms-of-use.html">Terms of use</a></li>
        </ul></details>
        <details class="site-footer__group" open><summary><h3>Reach us</h3></summary><div class="site-footer__contact">
          <a href="${BUSINESS.mapsUrl}" target="_blank" rel="noopener noreferrer">${ICONS.pin}<span>${BUSINESS.address}</span></a>
          <a href="${BUSINESS.phoneHref}">${ICONS.phone}<span>${BUSINESS.phoneDisplay}</span></a>
          <a href="mailto:${BUSINESS.email}">${ICONS.mail}<span>${BUSINESS.email}</span></a>
          <span>${ICONS.clock}<span>${BUSINESS.hours}</span></span>
        </div></details>
      </div>
      <div class="site-footer__legal">
        <span>© ${new Date().getFullYear()} ${BUSINESS.name}. ${BUSINESS.disclaimer}</span>
        <span>Rates &amp; terms shown are indicative. Credit is subject to lender approval.</span>
      </div>
    </div>
  </footer>`;
}

function actionBar() {
  const action = (className, content, label, href, extra = '') => href
    ? `<a class="action-bar__btn ${className}" href="${href}" aria-label="${label}" title="${label}"${extra}><span class="action-bar__icon">${content}</span><span class="action-bar__label" aria-hidden="true">${label}</span></a>`
    : `<button class="action-bar__btn ${className}" type="button" aria-label="${label}" title="${label}"${extra}><span class="action-bar__icon">${content}</span><span class="action-bar__label" aria-hidden="true">${label}</span><span class="action-bar__pulse" aria-hidden="true"></span></button>`;

  return `
  <div class="action-bar" role="group" aria-label="Quick actions">
    ${action('action-bar__btn--call', ICONS.phone, 'Call', BUSINESS.phoneHref)}
    ${action('action-bar__btn--whatsapp', ICONS.whatsapp, 'WhatsApp', BUSINESS.whatsapp, ' target="_blank" rel="noopener noreferrer"')}
    ${action('action-bar__btn--apply', ICONS.arrow, 'Apply now', 'contact.html#enquiry')}
    ${action('action-bar__btn--ai assistant-toggle', ICONS.spark, 'Ask AI', '', ' aria-expanded="false" aria-controls="assistantPanel"')}
  </div>
  <aside class="assistant-panel" id="assistantPanel" aria-label="AS Financial site guide" aria-hidden="true" inert>
    <div class="assistant-panel__head">
      <div class="assistant-panel__brand"><strong>AS Financial AI</strong><small><span aria-hidden="true"></span>Site guide</small></div>
      <button class="assistant-panel__close" type="button" id="assistantClose" aria-label="Close assistant">${ICONS.close}</button>
    </div>
    <div class="assistant-panel__note">Ask about anything on this site — loans, lenders, documents, calculators, guides and contact details.</div>
    <div class="assistant-panel__log" id="assistantLog" role="log" aria-live="polite">
      <div class="msg msg--bot">Hello. I can answer questions from this website and point you to the right page. What would you like to know?</div>
    </div>
    <div class="assistant-panel__suggestions" id="assistantSuggestions"></div>
    <form class="assistant-panel__form" id="assistantForm">
      <label class="sr-only" for="assistantInput">Ask a question</label>
      <input id="assistantInput" name="question" type="text" placeholder="Ask about this website…" autocomplete="off" />
      <button type="submit" aria-label="Send question">${ICONS.send}</button>
    </form>
  </aside>`;
}

export function renderChrome() {
  const page = document.body.dataset.page || '';
  const mountHeader = document.getElementById('siteHeaderMount');
  const mountFooter = document.getElementById('siteFooterMount');
  const mountActions = document.getElementById('actionBarMount');
  if (mountHeader) mountHeader.innerHTML = header(page);
  if (mountFooter) mountFooter.innerHTML = footer();
  if (mountActions) mountActions.innerHTML = actionBar();
}

export const icons = ICONS;
