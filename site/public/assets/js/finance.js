// Pure, dependency-free financial maths used by all four calculators.
// Verified by site/scripts/check.js. No rates are asserted as offers.

const safe = (n) => (Number.isFinite(Number(n)) ? Number(n) : 0);
const nonNegative = (n) => Math.max(0, safe(n));

export function emi(principal, annualRate, months) {
  const p = nonNegative(principal);
  const n = Math.max(1, Math.round(nonNegative(months)));
  const r = safe(annualRate) / 1200;
  const monthly = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPayable = monthly * n;
  return {
    principal: p,
    annualRate: safe(annualRate),
    months: n,
    monthly,
    totalPayable,
    totalInterest: Math.max(0, totalPayable - p)
  };
}

export function affordability(monthlyIncome, monthlyObligations, annualRate, years, foir = 0.5) {
  const income = nonNegative(monthlyIncome);
  const obligations = nonNegative(monthlyObligations);
  const n = Math.max(1, Math.round(nonNegative(years) * 12));
  const r = safe(annualRate) / 1200;
  const capacity = Math.max(0, income * foir - obligations);
  const factor = Math.pow(1 + r, n);
  const loan = capacity === 0 ? 0 : r === 0 ? capacity * n : (capacity * (factor - 1)) / (r * factor);
  return {
    monthlyIncome: income,
    monthlyObligations: obligations,
    monthlyCapacity: capacity,
    annualRate: safe(annualRate),
    months: n,
    foir,
    loanAmount: Math.max(0, loan)
  };
}

export function downPayment(propertyValue, down, annualRate, years) {
  const value = nonNegative(propertyValue);
  const paid = Math.min(value, nonNegative(down));
  const loan = Math.max(0, value - paid);
  const result = emi(loan, annualRate, Math.max(1, Math.round(nonNegative(years) * 12)));
  return {
    propertyValue: value,
    downPayment: paid,
    downPercent: value === 0 ? 0 : (paid / value) * 100,
    loanAmount: loan,
    ...result
  };
}

export function balanceTransfer(outstanding, oldRate, newRate, months) {
  const balance = nonNegative(outstanding);
  const n = Math.max(1, Math.round(nonNegative(months)));
  const old = emi(balance, oldRate, n);
  const next = emi(balance, newRate, n);
  const monthlySaving = Math.max(0, old.monthly - next.monthly);
  return {
    outstanding: balance,
    months: n,
    oldRate: safe(oldRate),
    newRate: safe(newRate),
    oldEmi: old.monthly,
    newEmi: next.monthly,
    monthlySaving,
    totalInterestSaving: Math.max(0, old.totalInterest - next.totalInterest),
    oldTotalInterest: old.totalInterest,
    newTotalInterest: next.totalInterest
  };
}

export function amortizationSchedule(principal, annualRate, months) {
  const result = emi(principal, annualRate, months);
  const r = safe(annualRate) / 1200;
  let balance = result.principal;
  const rows = [];
  for (let month = 1; month <= result.months; month += 1) {
    const interest = balance * r;
    const component = Math.min(balance, Math.max(0, result.monthly - interest));
    balance = Math.max(0, balance - component);
    rows.push({ month, payment: result.monthly, principal: component, interest, balance });
  }
  return rows;
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
});

export function formatINR(value) {
  return inrFormatter.format(Math.round(nonNegative(value)));
}

export function formatCompactINR(value) {
  const n = nonNegative(value);
  if (n >= 10000000) return `₹${trim(n / 10000000)} Cr`;
  if (n >= 100000) return `₹${trim(n / 100000)} L`;
  if (n >= 1000) return `₹${trim(n / 1000)} K`;
  return `₹${Math.round(n)}`;
}

function trim(value) {
  return value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2).replace(/\.0+$|(?<=\.[0-9])0+$/, '');
}
