// Client-side routers for individual loan, guide and calculator pages.
// Metadata is updated so SEO/OG tags match the selected record.

import { PRODUCTS, GUIDES, IMAGES, BUSINESS, LENDER_DISCLAIMER, IMAGE_SIZES, LENDERS } from './content.js';
import {
  categoryLabel, lenderLead, lenderDescription, lenderDisclaimer, lenderFacts,
  lenderBenefits, lenderProducts, relatedLenders, lenderLogo
} from './lender-view.js';
import { calculatorTools } from './calculators.js';
import { PUBLIC_SITE_URL } from './site-config.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

const BASE = PUBLIC_SITE_URL.replace(/\/$/, '');

function setMeta(selector, attribute, key, value) {
  let node = document.head.querySelector(selector);
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attribute, key);
    document.head.appendChild(node);
  }
  node.setAttribute('content', value);
}

function setSeo({ title, description, path }) {
  document.title = title;
  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = `${BASE}${path}`;
  setMeta('meta[name="description"]', 'name', 'description', description);
  setMeta('meta[property="og:title"]', 'property', 'og:title', title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', description);
  setMeta('meta[property="og:url"]', 'property', 'og:url', `${BASE}${path}`);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
}

function setStructuredData(data) {
  let node = document.getElementById('dynamic-jsonld');
  if (!node) {
    node = document.createElement('script');
    node.type = 'application/ld+json';
    node.id = 'dynamic-jsonld';
    document.head.appendChild(node);
  }
  node.textContent = JSON.stringify(data);
}

function imagePaths(file) {
  const base = `assets/img/${file}`;
  const small = file.replace('-1200.jpg', '-800.jpg');
  return {
    src: base,
    small: `assets/img/${small}`,
    webp: base.replace(/\.jpg$/, '.webp'),
    smallWebp: `assets/img/${small}`.replace(/\.jpg$/, '.webp'),
    size: IMAGE_SIZES[file] || [1200, 800]
  };
}

function renderLoanPage() {
  const slug = new URLSearchParams(window.location.search).get('product') || '';
  const product = PRODUCTS.find((item) => item.slug === slug) || PRODUCTS[0];
  const path = `/loan-detail.html?product=${product.slug}`;
  setSeo({
    title: `${product.title} | ${BUSINESS.displayName}`,
    description: `${product.tag}. ${product.bullets.join('; ')}. ${product.disclaimer}`,
    path
  });
  setStructuredData({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE}/index.html` },
      { '@type': 'ListItem', position: 2, name: 'Loan products', item: `${BASE}/loans.html` },
      { '@type': 'ListItem', position: 3, name: product.title, item: `${BASE}${path}` }
    ]
  });

  const title = document.getElementById('detailTitle');
  if (title) title.textContent = product.title;
  const crumb = document.getElementById('detailCrumb');
  if (crumb) crumb.textContent = product.shortTitle;
  const lead = document.getElementById('detailLead');
  if (lead) lead.textContent = `${product.tag}. ${product.bestFor}. ${product.commonUse}.`;
  const image = document.getElementById('detailImage');
  if (image) {
    const paths = imagePaths(IMAGES.products[product.slug] || 'home-loans-1200.jpg');
    const source = document.getElementById('detailImageSource');
    if (source) {
      source.srcset = `${paths.smallWebp} 800w, ${paths.webp} 1200w`;
      source.sizes = '(max-width: 900px) 100vw, 45vw';
    }
    image.src = paths.src;
    image.srcset = `${paths.small} 800w, ${paths.src} 1200w`;
    image.sizes = '(max-width: 900px) 100vw, 45vw';
    image.width = paths.size[0];
    image.height = paths.size[1];
    image.alt = `${product.title} — published product information`;
  }
  const bullets = document.getElementById('detailBullets');
  if (bullets) bullets.innerHTML = product.bullets.map((item, index) => `<article class="detail-card" aria-label="${escape(item)}" style="--reveal-index:${index}">
      <span class="detail-card__mark" aria-hidden="true">✦</span>
      <span class="detail-card__num" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
      <p>${escape(item)}</p>
    </article>`).join('');
  const points = document.getElementById('detailPoints');
  if (points) points.innerHTML = product.points.map((item) => `<li>${escape(item)}</li>`).join('');
  const docs = document.getElementById('detailDocs');
  if (docs) docs.innerHTML = product.documents.map((group) => `<li><strong>${escape(group.title)}:</strong> ${escape(group.items.join(', '))}</li>`).join('');
  const disclaimer = document.getElementById('detailDisclaimer');
  if (disclaimer) disclaimer.textContent = `${product.disclaimer} ${LENDER_DISCLAIMER}`;
  const formProduct = document.getElementById('enquiryProduct');
  if (formProduct) formProduct.value = product.shortTitle;
  const related = document.getElementById('relatedProducts');
  if (related) {
    const others = PRODUCTS.filter((item) => item.slug !== product.slug).slice(0, 3);
    related.innerHTML = others.map((item) => `<a class="calc-tile" href="loan-detail.html?product=${item.slug}">
      <span class="calc-tile__num">✦</span><h3>${escape(item.title)}</h3><p>${escape(item.tag)}</p>
    </a>`).join('');
  }
}

function renderGuidePage() {
  const slug = new URLSearchParams(window.location.search).get('guide') || '';
  const guide = GUIDES.find((item) => item.slug === slug) || GUIDES[0];
  const path = `/guide.html?guide=${guide.slug}`;
  setSeo({ title: `${guide.title} | AS Financial Guides`, description: guide.excerpt, path });
  setStructuredData({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.excerpt,
    author: { '@type': 'Organization', name: BUSINESS.name }
  });

  const title = document.getElementById('guideTitle');
  if (title) title.textContent = guide.title;
  const meta = document.getElementById('guideMeta');
  if (meta) meta.textContent = `${guide.category} · ${guide.readTime}`;
  const crumb = document.getElementById('guideCrumb');
  if (crumb) crumb.textContent = guide.title;
  const cover = document.getElementById('guideCover');
  if (cover) {
    const file = IMAGES.guides[guide.slug] || 'guide-documents-commonly-needed-for-a-home-loan-1200.jpg';
    const paths = imagePaths(file);
    const source = document.getElementById('guideCoverSource');
    if (source) {
      source.srcset = `${paths.smallWebp} 800w, ${paths.webp} 1200w`;
      source.sizes = '(max-width: 900px) 100vw, 70vw';
    }
    cover.src = paths.src;
    cover.srcset = `${paths.small} 800w, ${paths.src} 1200w`;
    cover.sizes = '(max-width: 900px) 100vw, 70vw';
    cover.width = paths.size[0];
    cover.height = paths.size[1];
    cover.alt = guide.title;
    cover.loading = 'eager';
  }
  const body = document.getElementById('guideBody');
  if (body) {
    // The published excerpt is already shown as the lead. Avoid repeating it
    // verbatim as the first body paragraph.
    const contentBlocks = guide.body.filter((block, index) => !(
      index === 0 && block.type === 'p' && block.text === guide.excerpt
    ));
    const blocks = contentBlocks.map((block) => {
      if (block.type === 'h2') return `<h2>${escape(block.text)}</h2>`;
      if (block.type === 'ul') return `<ul>${block.items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`;
      return `<p>${escape(block.text)}</p>`;
    }).join('');
    const note = guide.bodyAvailable ? '' : `<p class="disclaimer">This is the published summary of the guide. For a full walkthrough tailored to your profile, speak with an advisor.</p>`;
    body.innerHTML = `<p class="section-lead">${escape(guide.excerpt)}</p>${blocks}${note}`;
  }
  const related = document.getElementById('relatedGuides');
  if (related) {
    related.innerHTML = GUIDES.filter((item) => item.slug !== guide.slug).slice(0, 3)
      .map((item) => `<a class="calc-tile" href="guide.html?guide=${item.slug}"><span class="calc-tile__num">✦</span><h3>${escape(item.title)}</h3><p>${escape(item.excerpt)}</p></a>`).join('');
  }
}

function renderLenderPage() {
  const slug = new URLSearchParams(window.location.search).get('lender') || '';
  const found = LENDERS.find((item) => item.slug === slug);
  const lender = found || LENDERS[0];
  if (slug && !found) {
    const title = document.getElementById('lenderTitle');
    if (title) title.textContent = 'Lender not found';
    const lead = document.getElementById('lenderLead');
    if (lead) lead.innerHTML = 'The requested lender profile could not be found. <a class="text-link" href="lenders.html">View lender directory</a>.';
    const crumb = document.getElementById('lenderCrumb');
    if (crumb) crumb.textContent = 'Not found';
    return;
  }
  const path = `/lender-detail.html?lender=${lender.slug}`;
  const category = categoryLabel(lender);
  setSeo({
    title: `${lender.name} | Lender Profile | AS Financial Services`,
    description: lenderDescription(lender),
    path
  });
  setStructuredData({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE}/index.html` },
      { '@type': 'ListItem', position: 2, name: 'Lender directory', item: `${BASE}/lenders.html` },
      { '@type': 'ListItem', position: 3, name: lender.name, item: `${BASE}${path}` }
    ]
  });

  const setText = (id, value) => {
    const node = document.getElementById(id);
    if (node) node.textContent = value;
  };
  const setHtml = (id, value) => {
    const node = document.getElementById(id);
    if (node) node.innerHTML = value;
  };
  setText('lenderTitle', lender.name);
  setText('lenderCrumb', lender.name);
  setText('lenderCategory', category);
  setText('lenderLead', lenderLead(lender));
  setText('lenderDisclaimer', lenderDisclaimer());
  setHtml('lenderFacts', lenderFacts(lender));
  setHtml('lenderBenefits', lenderBenefits(lender));
  setHtml('lenderProducts', lenderProducts(lender));
  setHtml('relatedLenders', relatedLenders(lender));

  const enquiryUrl = `contact.html?lender=${lender.slug}#enquiry`;
  ['lenderContactHero', 'lenderContactAside'].forEach((id) => {
    const link = document.getElementById(id);
    if (link) {
      link.href = enquiryUrl;
      link.setAttribute('aria-label', `Discuss ${lender.name} with an advisor`);
    }
  });

  const logo = lenderLogo(lender);
  const image = document.getElementById('lenderLogo');
  const mark = document.getElementById('lenderMark');
  if (image) {
    image.hidden = !logo.src;
    if (logo.src) {
      image.src = logo.src;
      image.alt = `${lender.name} logo`;
    }
  }
  if (mark) {
    mark.hidden = Boolean(logo.src);
    mark.textContent = logo.initials;
    mark.style.background = logo.color;
  }
}

function renderCalculatorPage() {
  const aliases = { 'tax-saving': 'home-loan-tax-saving' };
  const requestedRaw = new URLSearchParams(window.location.search).get('tool') || 'emi';
  const requested = aliases[requestedRaw] || requestedRaw;
  const tool = calculatorTools.includes(requested) ? requested : 'emi';
  document.body.dataset.calc = tool;
  const names = {
    emi: 'EMI Calculator',
    affordability: 'Loan Affordability Calculator',
    'down-payment': 'Down Payment Calculator',
    'balance-transfer': 'Balance Transfer Calculator',
    prepayment: 'Prepayment Calculator',
    tenure: 'Tenure Calculator',
    'buy-vs-rent': 'Buy vs Rent Calculator',
    'home-loan-tax-saving': 'Home Loan Tax Saving Calculator'
  };
  setSeo({
    title: `${names[tool]} | AS Financial Calculators`,
    description: `Use the ${names[tool].toLowerCase()} to explore indicative figures. Results are not offers or approvals.`,
    path: `/calculator.html?tool=${tool}`
  });
  const tabs = document.querySelectorAll('.calc-tab');
  tabs.forEach((tab) => tab.setAttribute('aria-current', String(tab.dataset.tool === tool)));
  const pageTitle = document.getElementById('calcPageTitle');
  if (pageTitle) pageTitle.textContent = names[tool];
  const crumb = document.getElementById('calcCrumb');
  if (crumb) crumb.textContent = names[tool];
}

export function initDynamicPages() {
  const view = document.body.dataset.view;
  if (view === 'loan') renderLoanPage();
  else if (view === 'guide') renderGuidePage();
  else if (view === 'lender') renderLenderPage();
  else if (view === 'calculator') renderCalculatorPage();
}
