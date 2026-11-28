// Original shared chrome for the new site. Content comes from content.js only.
import { BUSINESS, LENDERS, PRODUCTS } from './content.js';

const NAV = [
  { label: 'Home', href: 'index.html', key: 'home' },
  { label: 'Loan products', href: 'loans.html', key: 'loans' },
  { label: 'Lender directory', href: 'lenders.html', key: 'lenders' },
  { label: 'Calculators', href: 'calculators.html', key: 'calculators' },
  { label: 'Guides', href: 'guides.html', key: 'guides' },
  { label: 'About', href: 'about.html', key: 'about' },
  { label: 'Contact', href: 'contact.html', key: 'contact' }
];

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
  const items = [
    `Loan assistance in ${BUSINESS.topbarLocation}`,
    BUSINESS.hours,
    `Call ${BUSINESS.phoneShort}`,
    `${LENDERS.length} lending partners across PSU, private and NBFC/HFC`,
    `${PRODUCTS.length} loan products`,
    'Home · Personal · Business · Education loans',
    BUSINESS.disclaimer
  ];
  const group = (hidden = false) => `<div class="ticker__group"${hidden ? ' aria-hidden="true"' : ''}>${items.map((item) => `<span class="ticker__item">${item}</span>`).join('')}</div>`;
  return `
  <div class="ticker" role="group" aria-label="Business highlights">
    <span class="ticker__label">At a glance</span>
    <div class="ticker__viewport"><div class="ticker__track">${group()}${group(true)}</div></div>
  </div>`;
}

function header(page) {
  const links = NAV.map((item) => `<a class="nav__link" href="${item.href}"${page === item.key ? ' aria-current="page"' : ''}>${item.label}</a>`).join('');
  const mobile = NAV.map((item, index) => `<a href="${item.href}"${page === item.key ? ' aria-current="page"' : ''}>${item.label}<span>0${index + 1}</span></a>`).join('');
  return `
  <div class="topbar" role="region" aria-label="Business quick links">
    <div class="wrap wrap--wide topbar__inner">
      <div class="topbar__left">
        <span class="topbar__item">${ICONS.pin}<span>${BUSINESS.topbarLocation}</span></span>
        <span class="topbar__item">${ICONS.clock}<span>${BUSINESS.hours}</span></span>
      </div>
      <div class="topbar__right">
        <a class="topbar__item" href="${BUSINESS.phoneHref}" aria-label="Call ${BUSINESS.phoneDisplay}">${ICONS.phone}<span>${BUSINESS.phoneShort}</span></a>
        <a class="topbar__item" href="admin.html">${ICONS.lock}<span>Admin</span></a>
      </div>
    </div>
  </div>
  <div class="scroll-progress" aria-hidden="true"><span id="scrollProgress"></span></div>
  <div class="site-chrome">
    <header class="site-header" id="siteHeader">
      <div class="wrap wrap--wide site-header__inner">
        ${logo()}
        <nav class="nav" aria-label="Primary navigation">${links}</nav>
        <div class="header__actions">
          <a class="header__phone" href="${BUSINESS.phoneHref}"><span>✦</span>${BUSINESS.phoneDisplay}</a>
          <a class="btn btn--sm" href="contact.html#enquiry">Start a conversation <span class="btn__arrow">→</span></a>
          <button class="menu-toggle" type="button" id="menuToggle" aria-label="Open menu" aria-expanded="false" aria-controls="mobileNav"><span></span><span></span><span></span></button>
        </div>
      </div>
    </header>
    ${ticker()}
  </div>
  <nav class="mobile-nav" id="mobileNav" aria-label="Mobile navigation" inert>${mobile}
    <div class="mobile-nav__foot"><a class="btn btn--gold" href="contact.html#enquiry">Talk to an advisor ${ICONS.arrow}</a></div>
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
          <p class="site-footer__about">${BUSINESS.tagline}. ${BUSINESS.disclaimer}</p>
        </div>
        <div><h3>Explore</h3><ul>
          <li><a href="loans.html">Loan products</a></li><li><a href="lenders.html">Lender directory</a></li>
          <li><a href="calculators.html">Calculators</a></li><li><a href="guides.html">Guides &amp; insights</a></li>
        </ul></div>
        <div><h3>Company</h3><ul>
          <li><a href="about.html">About us</a></li><li><a href="contact.html">Contact</a></li>
          <li><a href="admin.html">Admin</a></li>
          <li><a href="privacy-policy.html">Privacy policy</a></li><li><a href="terms-of-use.html">Terms of use</a></li>
        </ul></div>
        <div><h3>Reach us</h3><div class="site-footer__contact">
          <a href="${BUSINESS.mapsUrl}" target="_blank" rel="noopener noreferrer">${ICONS.pin}<span>${BUSINESS.address}</span></a>
          <a href="${BUSINESS.phoneHref}">${ICONS.phone}<span>${BUSINESS.phoneDisplay}</span></a>
          <a href="mailto:${BUSINESS.email}">${ICONS.mail}<span>${BUSINESS.email}</span></a>
          <span>${ICONS.clock}<span>${BUSINESS.hours}</span></span>
        </div></div>
      </div>
      <div class="site-footer__legal">
        <span>© ${new Date().getFullYear()} ${BUSINESS.name}. ${BUSINESS.disclaimer}</span>
        <span>Rates &amp; terms shown are indicative. Credit is subject to lender approval.</span>
      </div>
    </div>
  </footer>`;
}

function actionBar() {
  return `
  <div class="action-bar" aria-label="Quick actions">
    <a class="action-bar__btn" href="${BUSINESS.phoneHref}">${ICONS.phone}<span>Call advisor</span></a>
    <a class="action-bar__btn" href="${BUSINESS.whatsapp}" target="_blank" rel="noopener noreferrer">${ICONS.whatsapp}<span>WhatsApp</span></a>
    <a class="action-bar__btn" href="contact.html#enquiry">${ICONS.arrow}<span>Apply now</span></a>
    <button class="action-bar__btn action-bar__btn--ai assistant-toggle" type="button" aria-expanded="false" aria-controls="assistantPanel">${ICONS.spark}<span>Ask AI</span></button>
  </div>
  <aside class="assistant-panel" id="assistantPanel" aria-label="AS Financial AI assistant" aria-hidden="true" inert>
    <div class="assistant-panel__head">
      <div><strong>AS Financial AI</strong><small>Frontend knowledge assistant</small></div>
      <button class="assistant-panel__close" type="button" id="assistantClose" aria-label="Close assistant">${ICONS.close}</button>
    </div>
    <div class="assistant-panel__note">Offline assistant: answers come only from this website's published information. No live AI model or personal data is used.</div>
    <div class="assistant-panel__log" id="assistantLog" role="log" aria-live="polite">
      <div class="msg msg--bot">Hello. I can explain products, documents, EMIs and next steps using this site's published information. What would you like to know?</div>
    </div>
    <div class="assistant-panel__suggestions" id="assistantSuggestions"></div>
    <form class="assistant-panel__form" id="assistantForm">
      <label class="sr-only" for="assistantInput">Ask a question</label>
      <input id="assistantInput" name="question" type="text" placeholder="Type your question…" autocomplete="off" />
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
