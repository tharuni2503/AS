'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { SAMPLE_ENQUIRIES, SAMPLE_FOLLOW_UP_DATES, SAMPLE_CALCULATOR_INPUTS } = require('./fixtures/test-samples.js');

test('test-only sample enquiries have required fields and no real PII', () => {
  assert.ok(Array.isArray(SAMPLE_ENQUIRIES) && SAMPLE_ENQUIRIES.length > 0);
  for (const e of SAMPLE_ENQUIRIES) {
    assert.equal(typeof e.name, 'string');
    assert.match(e.phone, /^\d{10}$/);
    assert.match(e.email, /@example\.invalid$/);
    assert.equal(typeof e.product, 'string');
    assert.equal(e.consent, true);
    assert.ok(e.submissionId.startsWith('test-'));
  }
});

test('test-only follow-up date samples distinguish valid and invalid formats', () => {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  for (const d of SAMPLE_FOLLOW_UP_DATES.valid) assert.match(d, iso);
  for (const d of SAMPLE_FOLLOW_UP_DATES.invalid) assert.doesNotMatch(d, iso);
  for (const d of SAMPLE_FOLLOW_UP_DATES.invalidCalendar) assert.match(d, iso);
  for (const d of SAMPLE_FOLLOW_UP_DATES.clear) assert.equal(d, '');
});

test('test-only calculator samples have finite numeric inputs', () => {
  for (const [name, input] of Object.entries(SAMPLE_CALCULATOR_INPUTS)) {
    for (const [k, v] of Object.entries(input)) {
      assert.equal(typeof v, 'number', `${name}.${k} should be number`);
      assert.ok(Number.isFinite(v), `${name}.${k} should be finite`);
    }
  }
});
