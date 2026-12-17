// Shared presentational helpers for lender directory cards and lender detail
// pages. Keeping the markup builders here lets the module router and the
// inline no-JS fallback stay byte-for-byte identical.

import { LENDERS, LENDER_CATEGORIES, LENDER_PRODUCT_LABELS, LENDER_DISCLAIMER } from './content.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

export function darken(hex, factor = 0.68) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return '#14243a';
  return `#${[0, 2, 4].map((index) => Math.round(parseInt(clean.slice(index, index + 2), 16) * factor)
    .toString(16).padStart(2, '0')).join('')}`;
}

export const categoryLabel = (lender) => LENDER_CATEGORIES[lender.category] || lender.category;

export const productNames = (lender) => lender.products.map(
  (slug) => LENDER_PRODUCT_LABELS[slug] || slug
);

export const lenderLead = (lender) => {
  const firstBenefit = lender.benefits[0] || 'Indicative terms for your profile.';
  const sentence = /[.!?]$/.test(firstBenefit) ? firstBenefit : `${firstBenefit}.`;
  return `${categoryLabel(lender)} lender. ${sentence} We explain the published ranges before you decide.`;
};

export const lenderDescription = (lender) => `${lender.name} - ${categoryLabel(lender).toLowerCase()} lender in the AS Financial directory. Indicative rate ${lender.rate}, tenure ${lender.tenure}, amount ${lender.amount}. Final terms depend on lender policy.`;

export const lenderDisclaimer = () => `${LENDER_DISCLAIMER} Inclusion in this directory is not an offer, quote or approval.`;

export function lenderFacts(lender) {
  const items = [
    ['01', 'Interest rate', lender.rate],
    ['02', 'Tenure', lender.tenure],
    ['03', 'Loan amount', lender.amount]
  ];
  return items.map(([num, label, value], index) => {
    const featured = index === 0 ? ' is-featured' : '';
    return `<section class="detail-info-card lender-fact-card${featured}">
      <div class="detail-info-card__head"><span class="detail-info-card__icon" aria-hidden="true">${num}</span><div><span class="tag">${escape(label)}</span><h3>${escape(value)}</h3></div></div>
    </section>`;
  }).join('');
}

export function lenderBenefits(lender) {
  return lender.benefits.map((benefit) => `<li>${escape(benefit)}</li>`).join('');
}

export function lenderProducts(lender) {
  return productNames(lender).map((name) => `<span>${escape(name)}</span>`).join('');
}

export function relatedLenders(lender) {
  const sameCategory = LENDERS.filter((item) => item.slug !== lender.slug && item.category === lender.category);
  const others = LENDERS.filter((item) => item.slug !== lender.slug && item.category !== lender.category);
  return [...sameCategory, ...others].slice(0, 3).map((item) => `<a class="calc-tile" href="lender-detail.html?lender=${item.slug}">
      <span class="calc-tile__num" aria-hidden="true">&rarr;</span><h3>${escape(item.name)}</h3><p>${escape(categoryLabel(item))} · ${escape(item.rate)}</p>
    </a>`).join('');
}

export function lenderLogo(lender) {
  return {
    src: lender.logo || '',
    initials: lender.initials,
    color: darken(lender.color)
  };
}

export function buildLenderFallback() {
  return Object.fromEntries(LENDERS.map((lender) => [lender.slug, {
    title: lender.name,
    crumb: lender.name,
    category: categoryLabel(lender),
    lead: lenderLead(lender),
    facts: lenderFacts(lender),
    benefits: lenderBenefits(lender),
    products: lenderProducts(lender),
    disclaimer: lenderDisclaimer(),
    related: relatedLenders(lender),
    logo: lenderLogo(lender)
  }]));
}
