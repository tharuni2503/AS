'use strict';

const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

let adapter;

before(async () => {
  await import(pathToFileURL(path.join(__dirname, '..', 'site', 'public', 'assets', 'js', 'published-content.js')).href);
  adapter = globalThis.ASPublishedContent;
  assert.ok(adapter && typeof adapter.adaptContent === 'function');
});

function statics() {
  return {
    products: [{
      slug: 'home-loans',
      title: 'Home Loans',
      shortTitle: 'Home Loan',
      tag: 'For your own home',
      description: 'Purchase, construction & top-up',
      bullets: ['Purchase', 'Construction'],
      points: ['Purchase'],
      documents: [{ title: 'Identity & address', items: ['Aadhaar, PAN'] }],
      detailOverview: 'Bundled overview',
      disclaimer: 'Subject to lender policy.'
    }],
    testimonials: [{ name: 'Bundled', quote: 'Bundled quote', product: 'Home loan', source: 'Google review' }],
    lenders: [{
      slug: 'sbi',
      name: 'SBI',
      initials: 'SB',
      color: '#1f6fb5',
      logo: 'assets/img/lenders/sbi.svg',
      rate: '7.25% – 8.45%*',
      tenure: 'Up to 30 years',
      amount: 'Up to ₹1 Cr',
      benefits: ['Public sector bank'],
      products: ['home']
    }],
    gallery: [{ id: 'BUNDLED', src: 'assets/img/gallery/banner.jpg', caption: 'Bundled' }],
    posts: [{ id: 'BUNDLED', title: 'Bundled post' }]
  };
}

function contentState() {
  const base = statics();
  return {
    PRODUCTS: base.products,
    TESTIMONIALS: base.testimonials,
    LENDERS: base.lenders,
    GALLERY: base.gallery,
    POSTS: base.posts,
    IMAGES: { products: { 'home-loans': 'home-loans-1200.jpg' }, guides: {} },
    HOME_LOAN_IMAGES: { 'home-loans': { file: 'home-loan.jpg', alt: 'Modern family home' } }
  };
}

function fakeDocument() {
  const attributes = {};
  return {
    documentElement: { setAttribute: (key, value) => { attributes[key] = value; } },
    attributes
  };
}

test('server arrays are authoritative; empty products/lenders keep bundled defaults', () => {
  const content = contentState();
  const adapted = adapter.adaptContent({
    scope: 'public',
    products: [],
    testimonials: [],
    lenders: [],
    gallery: [],
    posts: [],
    images: {}
  });
  adapter.apply(content, adapted);
  assert.equal(content.PRODUCTS.length, 1); // guarded
  assert.equal(content.TESTIMONIALS.length, 0);
  assert.equal(content.LENDERS.length, 1); // guarded
  assert.equal(content.GALLERY.length, 0);
  assert.equal(content.POSTS.length, 0);
});

test('sparse published products keep the existing render shape', () => {
  const base = statics();
  const adapted = adapter.adaptContent({
    scope: 'public',
    products: [{ id: 'PRD-1', slug: 'home-loans', name: 'Home Loans', description: 'Published description', rate: 8.4 }],
    __statics: { products: base.products, lenders: base.lenders }
  });
  const product = adapted.products[0];
  assert.equal(product.title, 'Home Loans');
  assert.equal(product.shortTitle, 'Home Loan');
  assert.equal(product.tag, 'For your own home');
  assert.equal(product.description, 'Published description');
  assert.deepEqual(product.bullets, base.products[0].bullets);
  assert.deepEqual(product.documents, base.products[0].documents);
  assert.equal(product.rate, 8.4);
});

test('testimonial source is preserved for public cards', () => {
  const adapted = adapter.adaptContent({
    scope: 'public',
    testimonials: [
      { name: 'A', quote: 'Great service', product: 'Home loan', source: 'Google review' },
      { name: 'B', quote: 'Helpful team', product: 'Personal loan' }
    ]
  });
  assert.equal(adapted.testimonials[0].source, 'Google review');
  assert.equal(adapted.testimonials[1].source, 'Customer feedback');
});

test('published lenders receive render-safe slug and initials', () => {
  const adapted = adapter.adaptContent({
    scope: 'public',
    lenders: [{ name: 'State Bank of India', category: 'psu', monogram: 'SBI', rate: '7.25%' }]
  });
  const lender = adapted.lenders[0];
  assert.equal(lender.slug, 'state-bank-of-india');
  assert.equal(lender.initials, 'SBI');
  assert.equal(lender.category, 'psu');
  assert.equal(lender.rate, '7.25%');
  assert.equal(lender.tenure, 'As per lender policy');
  assert.ok(Array.isArray(lender.benefits));
  assert.ok(Array.isArray(lender.products));
});

test('image overrides are mapped to product cards and home loan cards', () => {
  const content = contentState();
  adapter.apply(content, adapter.adaptContent({
    scope: 'public',
    images: { 'home-loan': 'assets/img/poster/home-loan.jpg' }
  }));
  assert.equal(content.IMAGES.products['home-loans'], 'assets/img/poster/home-loan.jpg');
  assert.equal(content.HOME_LOAN_IMAGES['home-loans'].file, 'assets/img/poster/home-loan.jpg');
});

test('load uses bundled content when the request is not OK', async () => {
  const content = contentState();
  const doc = fakeDocument();
  const result = await adapter.load(content, {
    fetch: async () => ({ ok: false, status: 503 }),
    document: doc,
    timeout: 20
  });
  assert.equal(result.source, 'static');
  assert.equal(doc.attributes['data-content-source'], 'static');
  assert.equal(content.PRODUCTS.length, 1);
});

test('load applies server arrays on a successful public response', async () => {
  const content = contentState();
  const doc = fakeDocument();
  const result = await adapter.load(content, {
    fetch: async () => ({
      ok: true,
      json: async () => ({ scope: 'public', updatedAt: '2026-01-01', products: [], images: {} })
    }),
    document: doc,
    timeout: 20
  });
  assert.equal(result.source, 'server');
  assert.equal(doc.attributes['data-content-source'], 'server');
  assert.equal(content.PRODUCTS.length, 1); // empty server array keeps bundled default
});
