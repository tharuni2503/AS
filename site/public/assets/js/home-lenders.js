import { LENDERS } from './content.js';

const mount = document.getElementById('homeLenderGrid');
if (mount) {
  const items = (LENDERS || []).filter((l) => l && (typeof l.logo === 'string' ? l.logo : (l.logo && l.logo.src))).slice(0, 18);
  mount.innerHTML = items.map((l) => {
    const src = typeof l.logo === 'string' ? l.logo : (l.logo && l.logo.src) || '';
    const name = String(l.name || 'Lender');
    const safeName = name.replace(/"/g, '&quot;');
    const slug = encodeURIComponent(String(l.slug || ''));
    return `<a class="home-lender-grid__item" href="lender-detail.html?lender=${slug}" title="${safeName}" aria-label="View ${safeName}"><img src="${src}" alt="${safeName} logo" loading="lazy" decoding="async" width="120" height="48"></a>`;
  }).join('');
}
