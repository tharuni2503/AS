(function () {
  function renderAll() {
  var lenders = {};

  var params = new URLSearchParams(window.location.search || '');
  var slug = (params.get('lender') || 'sbi').toLowerCase().trim() || 'sbi';

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function titleFromSlug(s) {
    return s.replace(/[-_]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); })
      .replace(/\bSbi\b/g, 'SBI').replace(/\bHdfc\b/g, 'HDFC').replace(/\bIcici\b/g, 'ICICI')
      .replace(/\bIdfc\b/g, 'IDFC').replace(/\bNbfc\b/g, 'NBFC').replace(/\bLic\b/g, 'LIC')
      .replace(/\bPnb\b/g, 'PNB').replace(/\bIifl\b/g, 'IIFL').replace(/\bHdb\b/g, 'HDB')
      .replace(/\bL&t\b/gi, 'L&T');
  }

  function categoryLabel(cat) {
    if (!cat) return 'Lender';
    if (cat === 'psu') return 'Public sector bank';
    if (cat === 'private') return 'Private bank';
    if (cat === 'nbfc') return 'NBFC / HFC';
    return cat;
  }

  var data = lenders[slug] || {
    title: titleFromSlug(slug),
    crumb: titleFromSlug(slug),
    category: 'Lender',
    lead: 'Published lender profile. We explain the indicative ranges and help you compare options before you decide.',
    facts: [["Interest rate", "As per lender profile*"], ["Tenure", "As per product*"], ["Loan amount", "As per eligibility*"], ["Processing / charges", "As per lender schedule*"]],
    note: 'Rates and terms are based on published lender information. Final offer depends on lender policy and profile.',
    benefits: ["Compare options with an advisor", "Understand eligibility and documents", "Support through the application process"],
    products: ["Home loan", "Personal loan", "Business loan", "Balance transfer"],
    logo: { src: '', initials: titleFromSlug(slug).slice(0, 2).toUpperCase(), color: '#1f4c6f' },
    related: []
  };

  function setText(id, value) { var el = document.getElementById(id); if (el) el.textContent = value; }
  function setHtml(id, value) { var el = document.getElementById(id); if (el) el.innerHTML = value; }

  function renderFacts(facts) {
    var icons = ['01', '02', '03'];
    var items = (facts || []).filter(function(f){ return !/processing|charge|emi/i.test(String(f[0]||'')); }).slice(0,3);
    return items.map(function (f, i) {
      var featured = i === 0 ? ' is-featured' : '';
      return '<section class="detail-info-card lender-fact-card' + featured + '"><div class="detail-info-card__head"><span class="detail-info-card__icon" aria-hidden="true">' + esc(icons[i] || String(i + 1)) + '</span><div><span class="tag">' + esc(f[0]) + '</span><h3>' + esc(f[1]) + '</h3></div></div></section>';
    }).join('');
  }

  function renderRelated(items) {
    return (items || []).map(function (r) {
      return '<a class="calc-tile" href="' + esc(r.href) + '">' +
        '<span class="calc-tile__num" aria-hidden="true">&rarr;</span>' +
        '<div><h3 class="calc-tile__title">' + esc(r.title) + '</h3><p>' + esc(r.meta || '') + '</p>' +
      '</a>';
    }).join('');
  }

  setText('lenderCrumb', data.crumb || data.title);
  setText('lenderTitle', data.title);
  setText('lenderCategory', data.category);
  setText('lenderLead', data.lead);
  document.title = data.title + ' | Lender Profile | AS Financial Services';

  setHtml('lenderFacts', renderFacts(data.facts || []));
  setHtml('lenderBenefits', (data.benefits || []).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join(''));
  setHtml('lenderProducts', (data.products || []).map(function (p) { return '<span>' + esc(p) + '</span>'; }).join(''));
  setText('lenderDisclaimer', data.note || '*Indicative rates/terms only.');
  setHtml('relatedLenders', renderRelated(data.related || []));

  var contact = 'contact.html?lender=' + encodeURIComponent(slug) + '#enquiry';
  ['lenderContactHero', 'lenderContactAside'].forEach(function (id) {
    var link = document.getElementById(id);
    if (link) link.href = contact;
  });

  var image = document.getElementById('lenderLogo');
  var mark = document.getElementById('lenderMark');
  if (image) {
    image.hidden = !data.logo.src;
    if (data.logo.src) {
      image.src = data.logo.src;
      image.alt = data.title + ' logo';
    }
  }
  if (mark) {
    mark.hidden = Boolean(data.logo.src);
    mark.textContent = data.logo.initials || 'AS';
    mark.style.background = data.logo.color || '#1f4c6f';
  }

  // Live Ambak rate sync
  fetch('/api/content?scope=public', { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (payload) {
      if (!payload || !Array.isArray(payload.lenders)) return;
      var lender = payload.lenders.find(function (l) { return l && String(l.slug || '').toLowerCase() === slug; });
      if (!lender) return;
      var rate = lender.rate || lender.interestRate || lender.r || '';
      if (rate) {
        document.querySelectorAll('.detail-info-card').forEach(function (card) {
          var tag = card.querySelector('.tag');
          var h3 = card.querySelector('h3');
          if (tag && h3 && /interest rate/i.test(tag.textContent || '')) h3.textContent = rate;
        });
      }
      if (lender.rateSource === 'ambak') {
        var facts = document.getElementById('lenderFacts');
        if (facts && !facts.querySelector('[data-rate-source-note]')) {
          var note = document.createElement('p');
          note.setAttribute('data-rate-source-note', '');
          note.className = 'lender-rate-note';
          note.textContent = 'Interest rate auto-synced from Ambak. Indicative only; final rate and approval depend on lender policy and profile.';
          facts.parentNode.insertBefore(note, facts.nextSibling);
        }
      }
      // Update logo/category/lead from live data when available
      if (lender.logo && image) { image.hidden = false; image.src = lender.logo; image.alt = (lender.name || data.title) + ' logo'; if (mark) mark.hidden = true; }
      if (lender.name) setText('lenderTitle', lender.name);
      if (lender.category) {
        setText('lenderCategory', categoryLabel(lender.category));
      }

      // Build related lenders from live data
      var others = payload.lenders.filter(function (l) { return l && String(l.slug || '').toLowerCase() !== slug && l.active !== false && l.published !== false; }).slice(0, 3);
      if (others.length) {
        setHtml('relatedLenders', renderRelated(others.map(function (r) {
          var rcat = categoryLabel(r.category);
          var meta = rcat + (r.rate ? ' · ' + r.rate : '');
          return { href: 'lender-detail.html?lender=' + encodeURIComponent(r.slug || ''), title: r.name || r.slug || 'Lender', meta: meta };
        })));
      }
    })
    .catch(function () {});
  }
  renderAll();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderAll);
  window.addEventListener('load', function(){ setTimeout(renderAll, 60); });
})();
