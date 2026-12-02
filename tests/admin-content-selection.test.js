'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const BUNDLES = [
  ['live bundle', path.join(ROOT, 'site', 'public', 'assets', 'js', 'admin.js')],
  ['root bundle', path.join(ROOT, 'assets', 'js', 'admin.js')]
];
const HTML_FILES = [
  ['live admin', path.join(ROOT, 'site', 'public', 'admin.html')],
  ['root admin', path.join(ROOT, 'admin.html')]
];
const CSS_FILES = [
  ['live admin CSS', path.join(ROOT, 'site', 'public', 'assets', 'css', 'admin.css')],
  ['root admin CSS', path.join(ROOT, 'assets', 'css', 'admin.css')]
];

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

function balancedSlice(source, start, opens, closes, terminator) {
  let depth = 0;
  for (let i = start; i < source.length; i += 1) {
    const ch = source[i];
    if (opens.includes(ch)) depth += 1;
    else if (closes.includes(ch)) depth -= 1;
    else if (ch === terminator && depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unbalanced definition');
}

function extractFunction(source, name) {
  const plain = source.indexOf('function ' + name + '(');
  const asyncIndex = source.indexOf('async function ' + name + '(');
  let start = -1;
  if (asyncIndex >= 0 && (plain < 0 || asyncIndex < plain)) start = asyncIndex;
  else if (plain >= 0) start = plain;
  else throw new Error('Missing function ' + name);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unbalanced function ' + name);
}

function extractConst(source, name) {
  const start = source.indexOf('const ' + name + ' =');
  if (start < 0) throw new Error('Missing const ' + name);
  return balancedSlice(source, start, ['{', '(', '['], ['}', ')', ']'], ';');
}

function extractDefinition(source, name) {
  const functionIndex = (() => {
    const plain = source.indexOf('function ' + name + '(');
    const asyncIndex = source.indexOf('async function ' + name + '(');
    if (asyncIndex >= 0 && (plain < 0 || asyncIndex < plain)) return asyncIndex;
    return plain;
  })();
  const constIndex = source.indexOf('const ' + name + ' =');
  if (constIndex >= 0 && (functionIndex < 0 || constIndex < functionIndex)) return extractConst(source, name);
  return extractFunction(source, name);
}

function buildHelpers(file, names, deps) {
  const options = deps || {};
  const source = read(file);
  const definitions = names.map((name) => extractDefinition(source, name)).join('\n\n');
  const constNames = Object.keys(options).filter((key) => key !== 'testimonials');
  const assignments = [];
  if (Object.prototype.hasOwnProperty.call(options, 'testimonials')) {
    assignments.push('let testimonials = deps.testimonials;');
  }
  if (constNames.length) {
    assignments.push('const { ' + constNames.join(', ') + ' } = deps;');
  }
  const exposed = names.slice();
  if (Object.prototype.hasOwnProperty.call(options, 'testimonials')) {
    exposed.push('get testimonials() { return testimonials; }');
  }
  const body = assignments.join('\n') + '\n\n' + definitions + '\n\nreturn { ' + exposed.join(', ') + ' };';
  return new Function('deps', body)(options);
}

const IMAGE_SLOTS = [
  { key: 'home-loan', label: 'Home Loans', fallback: 'assets/img/original/home-loan.jpg' },
  { key: 'personal-loan', label: 'Personal Loans', fallback: 'assets/img/original/personal-loan.jpg' }
];

test('published testimonial validator keeps Google selection metadata and clamps rating', () => {
  const validate = require(path.join(ROOT, 'server', 'validate.js'));
  const result = validate.content('testimonials', [{
    id: 'TST-G1',
    name: 'Real Client',
    quote: 'The full review text is kept exactly.',
    product: 'Google Review',
    location: 'Google Maps',
    source: 'google_maps',
    googleReviewId: 'google-review-1',
    rating: 9,
    date: '2026-11-01',
    published: true
  }]);
  assert.equal(result.length, 1);
  assert.equal(result[0].googleReviewId, 'google-review-1');
  assert.equal(result[0].source, 'google_maps');
  assert.equal(result[0].rating, 5);
  assert.equal(result[0].date, '2026-11-01');
  assert.equal(result[0].quote, 'The full review text is kept exactly.');
});

for (const [label, file] of BUNDLES) {
  test(label + ': multi-term search helpers match every term', () => {
    const helpers = buildHelpers(file, ['searchTerms', 'matchesTerms'], {});
    const terms = helpers.searchTerms('  Home   hyderabad  ');
    assert.deepEqual(terms, ['home', 'hyderabad']);
    assert.equal(helpers.matchesTerms('Home Loan in Hyderabad', terms), true);
    assert.equal(helpers.matchesTerms('Personal loan in Hyderabad', terms), false);
  });

  test(label + ': product image slot detection and label', () => {
    const contentImages = { 'home-loan': 'data:image/jpeg;base64,AAAA' };
    const helpers = buildHelpers(file, ['productImageSlot', 'productImageLabel'], {
      CONTENT_IMAGE_SLOTS: IMAGE_SLOTS,
      contentImages
    });
    assert.equal(helpers.productImageSlot({ name: 'Home Loan' }), 'home-loan');
    assert.equal(helpers.productImageSlot({ name: 'Personal Loan' }), 'personal-loan');
    assert.equal(helpers.productImageSlot({ name: 'Business Loan' }), '');
    assert.equal(helpers.productImageLabel({ name: 'Home Loan' }), 'Card image: custom');
    assert.equal(helpers.productImageLabel({ name: 'Personal Loan' }), 'Card image: default');
  });

  test(label + ': Google review selection carries full text and metadata', async () => {
    const deps = {
      testimonials: [],
      uid: (prefix) => prefix + '-1',
      toast: () => {},
      persistTestimonials: async (next) => {
        deps.persisted = next;
        deps.testimonials.splice(0, deps.testimonials.length, ...next);
        return true;
      },
      $: () => null,
      document: { contains: () => false },
      fetchGoogleReviewsUI: async () => {}
    };
    const helperNames = label === 'live bundle'
      ? ['normalizeTestimonialText', 'testimonialContentKey', 'findGoogleTestimonial', 'setGoogleReviewSelection']
      : ['findGoogleTestimonial', 'setGoogleReviewSelection'];
    const helpers = buildHelpers(file, helperNames, deps);
    const review = {
      id: 'google-review-1',
      author: 'Real Client',
      text: 'A long, genuine Google review with several sentences.',
      rating: 5,
      time: '2026-11-01T10:30:00Z',
      source: 'google_maps'
    };
    assert.equal(await helpers.setGoogleReviewSelection(review, true), true);
    assert.equal(deps.persisted.length, 1);
    const selected = deps.persisted[0];
    assert.equal(selected.googleReviewId, 'google-review-1');
    assert.equal(selected.quote, review.text);
    assert.equal(selected.source, 'google_maps');
    assert.equal(selected.published, true);
    assert.equal(selected.date, '2026-11-01');
    assert.equal(helpers.findGoogleTestimonial(review), selected);

    deps.testimonials = deps.persisted.slice();
    assert.equal(await helpers.setGoogleReviewSelection(review, false), true);
    assert.equal(deps.persisted.length, 1);
    assert.equal(deps.persisted[0].published, false);
    assert.equal(deps.persisted[0].googleReviewId, 'google-review-1');

    deps.testimonials = deps.persisted.slice();
    assert.equal(await helpers.setGoogleReviewSelection(review, true), true);
    assert.equal(deps.persisted.length, 1);
    assert.equal(deps.persisted[0].published, true);
  });

  test('live bundle: curated review library has only genuine unique reviews', () => {
    if (label !== 'live bundle') return;
    const source = read(file);
    const reviews = new Function(extractDefinition(source, 'CURATED_REVIEWS') + '\nreturn CURATED_REVIEWS;')();
    assert.ok(reviews.length >= 11, 'All genuine Google reviews must be present');
    const seen = new Set();
    reviews.forEach((review) => {
      assert.notEqual(String(review.source || '').toLowerCase(), 'sample', 'Sample review found: ' + review.author);
      assert.ok(!/^GREV-SAMPLE-/i.test(String(review.id || '')), 'Sample review id found: ' + review.id);
      const key = [review.author, review.text].map((value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()).join('|');
      assert.ok(!seen.has(key), 'Duplicate review found: ' + review.author);
      seen.add(key);
    });
  });

  test('live bundle: testimonial cleanup removes samples and duplicate content', () => {
    if (label !== 'live bundle') return;
    const helpers = buildHelpers(file, [
      'normalizeTestimonialText', 'testimonialContentKey', 'testimonialKeys',
      'isGenuineTestimonial', 'dedupeTestimonials', 'sanitizeTestimonials'
    ], {});
    const cleaned = helpers.sanitizeTestimonials([
      { id: 'GREV-1', name: 'Real Client', quote: 'Smooth process!', published: false },
      { id: 'GREV-2', name: ' real client ', quote: 'smooth process', published: true },
      { id: 'GREV-SAMPLE-1', name: 'Sample Client', quote: 'Sample review', source: 'sample' },
      { id: 'GREV-3', name: 'Another Client', quote: 'Different review', published: true }
    ]);
    assert.equal(cleaned.length, 2);
    assert.equal(cleaned[0].name.trim().toLowerCase(), 'real client');
    assert.equal(cleaned[0].published, true);
    assert.equal(cleaned[1].name, 'Another Client');
  });

  test(label + ': testimonial writes require an ok:true server reply', async () => {
    const calls = [];
    const toasts = [];
    const deps = {
      window: { ASBackend: { content: async () => ({}), publish: async () => ({ ok: false }) } },
      testimonials: [{ id: 'TST-OLD', quote: 'Old' }],
      testimonialsServerBacked: true,
      save: { testimonials: () => calls.push('local') },
      sanitizeTestimonials: (list) => list,
      renderContent: () => {},
      friendlyError: () => 'The review could not be saved.',
      toast: (message, tone) => toasts.push({ message, tone }),
      $: () => null,
      fetchGoogleReviewsUI: async () => {}
    };
    const helpers = buildHelpers(file, ['serverContentReady', 'publishConfirmed', 'persistTestimonials'], deps);
    assert.equal(helpers.serverContentReady(true), true);
    assert.equal(await helpers.persistTestimonials([{ id: 'TST-NEW', quote: 'New' }], { failure: 'Save failed.' }), false);
    assert.equal(helpers.testimonials[0].id, 'TST-OLD');
    assert.equal(toasts.some((entry) => entry.tone === 'error'), true);

    deps.window.ASBackend.publish = async () => ({ ok: true, section: 'testimonials' });
    assert.equal(await helpers.persistTestimonials([{ id: 'TST-NEW', quote: 'New' }], { success: 'Saved.' }), true);
    assert.equal(helpers.testimonials[0].id, 'TST-NEW');
    assert.equal(toasts.some((entry) => entry.message === 'Saved.'), true);
  });

  test(label + ': product edit modal combines details and card image', () => {
    const source = read(file);
    assert.match(source, /name="imageSlot"/);
    assert.match(source, /name="cardImageMode"/);
    assert.match(source, /persistImages\(nextImages,/);
    assert.match(source, /data-select-google-review/);
    assert.doesNotMatch(source, /action === 'publish-google-review'[\s\S]{0,700}save\.testimonials\(\)/);
  });

  test('live bundle: review manager exposes search, filters, status and manual reviews', () => {
    if (label !== 'live bundle') return;
    const source = read(file);
    assert.match(source, /reviewSearch: '', reviewFilter: 'all'/);
    assert.match(source, /function reviewInitials\(/);
    assert.match(source, /function reviewStars\(/);
    assert.match(source, /\[data-review-filter\]/);
    assert.match(source, /filters\.reviewFilter/);
    assert.match(source, /data-select-google-review/);
    assert.match(source, /const extra = testimonials/);
    assert.match(source, /#published-summary/);
    assert.doesNotMatch(source, /content-item google-review-item/);
  });
}

for (const [label, file] of HTML_FILES) {
  test(label + ': search fields and consolidated image summary are present', () => {
    const html = read(file);
    for (const id of ['products-search', 'partners-search', 'products-summary', 'partners-summary', 'content-images-summary']) {
      assert.match(html, new RegExp('id="' + id + '"'), id);
    }
    assert.doesNotMatch(html, /id="content-images-list"/);
    assert.match(html, /id="reset-content-images-btn"/);
  });
}

test('live admin: review manager has library search, filters and homepage summary', () => {
  const html = read(path.join(ROOT, 'site', 'public', 'admin.html'));
  for (const id of ['review-search', 'review-filters', 'review-filter-all', 'review-filter-published', 'review-filter-hidden', 'google-reviews-meta', 'published-summary']) {
    assert.match(html, new RegExp('id="' + id + '"'), id);
  }
  assert.match(html, /<h2>Client reviews<\/h2>/);
  assert.match(html, /<h3>Review library<\/h3>/);
  assert.match(html, /<h3>On the homepage<\/h3>/);
  assert.match(html, /data-review-filter="all"/);
  assert.match(html, /data-review-filter="published"/);
  assert.match(html, /data-review-filter="hidden"/);
  assert.doesNotMatch(html, /<h2>Reviews &amp; testimonials<\/h2>/);
});

for (const [label, file] of CSS_FILES) {
  test(label + ': search icon gutter and review checkbox styles are present', () => {
    const css = read(file);
    assert.match(css, /\.admin-content \.search-field input\[type="search"][\s\S]{0,180}padding-left: 38px/);
    assert.match(css, /\.admin-content \.search-field \.icon[\s\S]{0,120}pointer-events: none/);
    assert.match(css, /\.google-review-text/);
    assert.match(css, /\.review-select/);
  });
}

test('live admin CSS: review manager cards, filters and mobile layout are styled', () => {
  const css = read(path.join(ROOT, 'site', 'public', 'assets', 'css', 'admin.css'));
  assert.match(css, /\.review-layout > \.card \+ \.card \{ margin-top: 0; \}/);
  assert.match(css, /\.review-grid \{ grid-template-columns: repeat\(auto-fill, minmax\(300px, 1fr\)\);/);
  assert.match(css, /\.review-card\.is-published/);
  assert.match(css, /\.review-filter\.is-active/);
  assert.match(css, /\.review-avatar/);
  assert.match(css, /\.published-rank/);
  assert.match(css, /@media \(max-width: 767px\) \{[\s\S]{0,500}\.review-grid \{ grid-template-columns: 1fr;/);
});
