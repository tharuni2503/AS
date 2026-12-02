'use strict';

// TEST-ONLY fixtures. Do not use in production, do not seed into live DB.
// No real customer PII; no fake testimonials/lenders/statistics.

const SAMPLE_ENQUIRIES = [
  {
    name: 'Test User One',
    phone: '9000000001',
    email: 'test.user.one@example.invalid',
    product: 'Home Loan',
    amount: '2500000',
    income: '75000',
    employment: 'Salaried',
    city: 'Hyderabad',
    source: 'Website form',
    message: 'Test enquiry for QA only.',
    consent: true,
    submissionId: 'test-submission-001'
  },
  {
    name: 'Test User Two',
    phone: '9000000002',
    email: 'test.user.two@example.invalid',
    product: 'Personal Loan',
    amount: '300000',
    city: 'Hyderabad',
    source: 'Website form',
    message: 'Test enquiry for QA only.',
    consent: true,
    submissionId: 'test-submission-002'
  }
];

const SAMPLE_FOLLOW_UP_DATES = {
  valid: ['2026-12-02', '2026-12-19', '2026-01-01'],
  invalid: ['Wed Dec 02', 'Sat Dec 19', '12/02/2026', 'not-a-date'],
  invalidCalendar: ['2026-13-40', '2026-02-31'],
  clear: ['']
};

const SAMPLE_CALCULATOR_INPUTS = {
  emi: { amount: 1000000, rate: 10, tenureYears: 10 },
  zeroRate: { amount: 120000, rate: 0, tenureYears: 1 },
  affordability: { income: 100000, obligations: 20000, rate: 10, tenureYears: 20 },
  downPayment: { propertyPrice: 5000000, savings: 1000000, rate: 9, tenureYears: 20 },
  balanceTransfer: { outstanding: 2000000, currentRate: 11, newRate: 9, remainingMonths: 120 }
};

module.exports = { SAMPLE_ENQUIRIES, SAMPLE_FOLLOW_UP_DATES, SAMPLE_CALCULATOR_INPUTS };
