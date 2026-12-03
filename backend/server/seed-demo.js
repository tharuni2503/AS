'use strict';

// LOCAL/DEV ONLY demo seed. Never run against production.
// Creates clearly-marked demo enquiries (source=DEMO_SEED, demo=true).
// Usage:
//   ALLOW_DEMO_SEED=true node server/seed-demo.js seed
//   ALLOW_DEMO_SEED=true node server/seed-demo.js clear

const fs = require('node:fs');
const path = require('node:path');

function guard() {
  if (process.env.ALLOW_DEMO_SEED !== 'true') {
    console.error('Refusing: set ALLOW_DEMO_SEED=true to run demo seed/clear.');
    process.exit(1);
  }
  if (String(process.env.NODE_ENV || '').toLowerCase() === 'production' && process.env.ALLOW_DEMO_SEED_PROD !== 'YES_I_UNDERSTAND') {
    console.error('Refusing: NODE_ENV=production. This script is for local/dev only.');
    process.exit(1);
  }
  if (process.env.DATABASE_URL || process.env.POSTGRES_URL) {
    console.error('Refusing: DATABASE_URL/POSTGRES_URL detected. Use local JSON store only (unset DB env vars).');
    process.exit(1);
  }
}

function uid() {
  return 'ASL-DEMO-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
}

function isoDaysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const DEMO_ENQUIRIES = [
  { name: 'Demo User - Home Loan', phone: '9000000001', email: 'demo.home@example.invalid', product: 'Home Loan', amount: '4500000', income: '120000', employment: 'Salaried', city: 'Hyderabad', message: 'Demo enquiry for local testing only.', status: 'New', followUpDate: isoDaysFromNow(0) },
  { name: 'Demo User - Personal Loan', phone: '9000000002', email: 'demo.personal@example.invalid', product: 'Personal Loan', amount: '300000', income: '65000', employment: 'Salaried', city: 'Hyderabad', message: 'Demo enquiry for local testing only.', status: 'Contacted', followUpDate: isoDaysFromNow(1) },
  { name: 'Demo User - Business Loan', phone: '9000000003', email: 'demo.business@example.invalid', product: 'Business Loan', amount: '1500000', income: '200000', employment: 'Self-employed', city: 'Hyderabad', message: 'Demo enquiry for local testing only.', status: 'Qualified', followUpDate: isoDaysFromNow(7) },
  { name: 'Demo User - Overdue Follow-up', phone: '9000000004', email: 'demo.overdue@example.invalid', product: 'Car Loan', amount: '800000', income: '90000', employment: 'Salaried', city: 'Hyderabad', message: 'Demo enquiry for local testing only.', status: 'In Progress', followUpDate: isoDaysFromNow(-2) },
  { name: 'Demo User - Completed', phone: '9000000005', email: 'demo.completed@example.invalid', product: 'Education Loan', amount: '1200000', income: '0', employment: 'Student', city: 'Hyderabad', message: 'Demo enquiry for local testing only.', status: 'Accepted', followUpDate: isoDaysFromNow(-1), followUpCompletedAt: new Date().toISOString() }
];

async function main() {
  guard();
  const cmd = String(process.argv[2] || '').toLowerCase();
  if (!['seed', 'clear'].includes(cmd)) {
    console.error('Usage: ALLOW_DEMO_SEED=true node server/seed-demo.js <seed|clear>');
    process.exit(1);
  }

  // Force JSON store for local demo
  delete process.env.DATABASE_URL;
  delete process.env.POSTGRES_URL;
  const store = require('./store-json.js');
  if (typeof store.load === 'function') await store.load();

  const all = await store.listEnquiries();
  const existingDemo = (Array.isArray(all) ? all : []).filter(e => e && (e.demo === true || e.source === 'DEMO_SEED'));

  if (cmd === 'clear') {
    let removed = 0;
    for (const e of existingDemo) {
      if (await store.removeEnquiry(e.id)) removed++;
    }
    console.log(JSON.stringify({ ok: true, action: 'clear', removed }));
    return;
  }

  if (existingDemo.length > 0) {
    console.log(JSON.stringify({ ok: true, action: 'seed', skipped: true, reason: 'demo records already exist; run clear first', existing: existingDemo.length }));
    return;
  }

  let added = 0;
  for (const d of DEMO_ENQUIRIES) {
    const now = new Date().toISOString();
    const enquiry = {
      id: uid(),
      receivedAt: now,
      handled: d.status !== 'New',
      status: d.status,
      followUpDate: d.followUpDate || '',
      followUpCompletedAt: d.followUpCompletedAt || '',
      followUpActivity: [],
      consent: true,
      consentAt: now,
      submissionId: 'DEMO-' + uid(),
      internalNotes: [],
      name: d.name,
      phone: d.phone,
      email: d.email,
      product: d.product,
      amount: d.amount,
      income: d.income || '',
      employment: d.employment || '',
      city: d.city || 'Hyderabad',
      source: 'DEMO_SEED',
      message: d.message || 'Demo enquiry for local testing only.',
      note: '',
      demo: true
    };
    await store.addEnquiry(enquiry);
    added++;
  }
  console.log(JSON.stringify({ ok: true, action: 'seed', added }));
}

main().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });
