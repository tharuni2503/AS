'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

async function loadFinance() {
  return import('../site/public/assets/js/finance.js');
}

function near(actual, expected, tolerance = 0.01) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `Expected ${expected}, got ${actual}`);
}

test('new calculator functions: prepayment reduces interest/tenure', async () => {
  const { prepayment } = await loadFinance();
  const r = prepayment(1000000, 10, 2, 5000);
  assert.ok(r.monthsSaved > 0);
  assert.ok(r.interestSaved > 0);
  assert.ok(r.newMonths < r.originalMonths);
  assert.equal(r.notAmortizing, false);
});

test('new calculator functions: prepayment zero extra has no saving', async () => {
  const { prepayment } = await loadFinance();
  const r = prepayment(1000000, 10, 2, 0);
  assert.equal(r.monthsSaved, 0);
  near(r.interestSaved, 0, 0.01);
});

test('tenureFromEmi returns feasible tenure and rejects impossible EMI', async () => {
  const { tenureFromEmi } = await loadFinance();
  const ok = tenureFromEmi(1000000, 10, 87915.89);
  assert.equal(ok.feasible, true);
  assert.equal(ok.months, 12);

  const bad = tenureFromEmi(1000000, 10, 1000);
  assert.equal(bad.feasible, false);
  assert.equal(bad.months, 0);
});

test('buyVsRent returns finite indicative comparison', async () => {
  const { buyVsRent } = await loadFinance();
  const r = buyVsRent({ propertyValue: 5000000, downPaymentAmount: 1000000, annualRate: 9, years: 20, monthlyRent: 25000, rentGrowthPct: 5, appreciationPct: 5, horizonYears: 10 });
  for (const k of ['buyingNetCost', 'rentingNetCost', 'futurePropertyValue', 'totalRent', 'totalEmiPaid']) {
    assert.ok(Number.isFinite(r[k]), `${k} should be finite`);
  }
  assert.equal(r.horizonYears, 10);
});

test('homeLoanTaxSaving clamps negatives and applies indicative caps', async () => {
  const { homeLoanTaxSaving } = await loadFinance();
  const r = homeLoanTaxSaving({ annualInterest: 350000, annualPrincipal: 200000, isSelfOccupied: true });
  assert.equal(r.eligibleInterest, 200000);
  assert.equal(r.eligiblePrincipal, 150000);
  assert.equal(r.totalDeduction, 350000);

  const neg = homeLoanTaxSaving({ annualInterest: -1, annualPrincipal: -1, isSelfOccupied: true });
  assert.equal(neg.totalDeduction, 0);
});

test('negative interest rates are clamped to zero', async () => {
  const { emi } = await loadFinance();
  const r = emi(120000, -5, 12);
  near(r.annualRate, 0, 0.0001);
  near(r.monthly, 10000, 0.01);
  near(r.totalInterest, 0, 0.01);
});
