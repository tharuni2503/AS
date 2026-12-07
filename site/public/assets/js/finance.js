// Pure, dependency-free financial maths used by all four calculators.
// Verified by site/scripts/check.js. No rates are asserted as offers.

const safe = (n) => (Number.isFinite(Number(n)) ? Number(n) : 0);
const nonNegative = (n) => Math.max(0, safe(n));

export function emi(principal, annualRate, months) {
  const p = nonNegative(principal);
  const n = Math.max(1, Math.round(nonNegative(months)));
  const rate = nonNegative(annualRate);
  const r = rate / 1200;
  const monthly = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPayable = monthly * n;
  return {
    principal: p,
    annualRate: rate,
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
  const rate = nonNegative(annualRate);
  const r = rate / 1200;
  const capacity = Math.max(0, income * foir - obligations);
  const factor = Math.pow(1 + r, n);
  const loan = capacity === 0 ? 0 : r === 0 ? capacity * n : (capacity * (factor - 1)) / (r * factor);
  return {
    monthlyIncome: income,
    monthlyObligations: obligations,
    monthlyCapacity: capacity,
    annualRate: rate,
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
  const oldR = nonNegative(oldRate);
  const newR = nonNegative(newRate);
  const old = emi(balance, oldR, n);
  const next = emi(balance, newR, n);
  const monthlySaving = Math.max(0, old.monthly - next.monthly);
  return {
    outstanding: balance,
    months: n,
    oldRate: oldR,
    newRate: newR,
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

export function prepayment(principal, annualRate, years, extraMonthly) {
  const base = emi(principal, annualRate, Math.max(1, Math.round(nonNegative(years) * 12)));
  const extra = nonNegative(extraMonthly);
  const r = nonNegative(annualRate) / 1200;
  if (extra <= 0 || base.principal <= 0) {
    return {
      principal: base.principal,
      annualRate: base.annualRate,
      originalMonths: base.months,
      newMonths: base.months,
      monthsSaved: 0,
      originalInterest: base.totalInterest,
      newInterest: base.totalInterest,
      interestSaved: 0,
      originalEmi: base.monthly,
      newEmi: base.monthly,
      extraMonthly: extra
    };
  }
  const payment = base.monthly + extra;
  // If payment doesn't cover interest, loan never amortizes.
  if (r > 0 && payment <= base.principal * r) {
    return {
      principal: base.principal,
      annualRate: base.annualRate,
      originalMonths: base.months,
      newMonths: base.months,
      monthsSaved: 0,
      originalInterest: base.totalInterest,
      newInterest: base.totalInterest,
      interestSaved: 0,
      originalEmi: base.monthly,
      newEmi: base.monthly,
      extraMonthly: extra,
      notAmortizing: true
    };
  }
  let balance = base.principal;
  let months = 0;
  let totalInterest = 0;
  const maxMonths = 1000;
  while (balance > 0.01 && months < maxMonths) {
    const interest = balance * r;
    const principalPart = Math.min(balance, payment - interest);
    if (principalPart <= 0) break;
    balance -= principalPart;
    totalInterest += interest;
    months += 1;
  }
  const newMonths = months || base.months;
  return {
    principal: base.principal,
    annualRate: base.annualRate,
    originalMonths: base.months,
    newMonths,
    monthsSaved: Math.max(0, base.months - newMonths),
    originalInterest: base.totalInterest,
    newInterest: Math.max(0, totalInterest),
    interestSaved: Math.max(0, base.totalInterest - totalInterest),
    originalEmi: base.monthly,
    newEmi: payment,
    extraMonthly: extra,
    notAmortizing: balance > 0.01
  };
}

export function tenureFromEmi(principal, annualRate, desiredEmi) {
  const p = nonNegative(principal);
  const rate = nonNegative(annualRate);
  const emiAmt = nonNegative(desiredEmi);
  const r = rate / 1200;
  if (p <= 0 || emiAmt <= 0) {
    return { principal: p, annualRate: rate, emi: emiAmt, months: 0, totalPayable: 0, totalInterest: 0, feasible: false, reason: 'Enter loan amount and EMI greater than zero.' };
  }
  if (r === 0) {
    const months = Math.ceil(p / emiAmt);
    return { principal: p, annualRate: rate, emi: emiAmt, months, totalPayable: emiAmt * months, totalInterest: Math.max(0, emiAmt * months - p), feasible: true, reason: '' };
  }
  const monthlyInterest = p * r;
  if (emiAmt <= monthlyInterest) {
    return { principal: p, annualRate: rate, emi: emiAmt, months: 0, totalPayable: 0, totalInterest: 0, feasible: false, reason: 'EMI must be greater than monthly interest to repay this loan.' };
  }
  const months = Math.ceil(Math.log(emiAmt / (emiAmt - monthlyInterest)) / Math.log(1 + r));
  const totalPayable = emiAmt * months;
  return { principal: p, annualRate: rate, emi: emiAmt, months, totalPayable, totalInterest: Math.max(0, totalPayable - p), feasible: true, reason: '' };
}

export function buyVsRent({ propertyValue, downPaymentAmount, annualRate, years, monthlyRent, rentGrowthPct, appreciationPct, horizonYears }) {
  const pv = nonNegative(propertyValue);
  const dp = Math.min(pv, nonNegative(downPaymentAmount));
  const loan = Math.max(0, pv - dp);
  const n = Math.max(1, Math.round(nonNegative(years) * 12));
  const horizon = Math.max(1, Math.min(Math.round(nonNegative(horizonYears) || nonNegative(years)), 40));
  const horizonMonths = horizon * 12;
  const loanRes = emi(loan, annualRate, n);
  const rent0 = nonNegative(monthlyRent);
  const rentGrowth = safe(rentGrowthPct) / 100;
  const appr = safe(appreciationPct) / 100;

  let totalRent = 0;
  let rent = rent0;
  for (let y = 0; y < horizon; y += 1) {
    totalRent += rent * 12;
    rent = rent * (1 + rentGrowth);
  }

  let totalEmiPaid = 0;
  let balance = loan;
  const r = nonNegative(annualRate) / 1200;
  for (let m = 0; m < horizonMonths; m += 1) {
    if (balance <= 0.01) break;
    const interest = balance * r;
    const pay = Math.min(balance + interest, loanRes.monthly);
    const principalPart = Math.max(0, pay - interest);
    balance = Math.max(0, balance - principalPart);
    totalEmiPaid += pay;
  }
  const futurePropertyValue = pv * Math.pow(1 + appr, horizon);
  const buyingNetCost = dp + totalEmiPaid + balance - futurePropertyValue;
  const rentingNetCost = totalRent;
  return {
    propertyValue: pv,
    downPayment: dp,
    loanAmount: loan,
    monthlyEmi: loanRes.monthly,
    horizonYears: horizon,
    totalRent,
    totalEmiPaid,
    outstandingAfterHorizon: balance,
    futurePropertyValue,
    buyingNetCost,
    rentingNetCost,
    difference: rentingNetCost - buyingNetCost // positive => buying cheaper by this estimate
  };
}

export function homeLoanTaxSaving({ annualInterest, annualPrincipal, isSelfOccupied = true }) {
  const interest = nonNegative(annualInterest);
  const principal = nonNegative(annualPrincipal);
  const interestCap = isSelfOccupied ? 200000 : interest; // self-occupied cap under Sec 24(b) old regime; let-out has different rules
  const eligibleInterest = Math.min(interest, isSelfOccupied ? 200000 : interest);
  const eligiblePrincipal = Math.min(principal, 150000); // 80C overall cap; indicative
  const totalDeduction = eligibleInterest + eligiblePrincipal;
  return {
    annualInterest: interest,
    annualPrincipal: principal,
    isSelfOccupied: !!isSelfOccupied,
    eligibleInterest,
    eligiblePrincipal,
    totalDeduction,
    interestCap: isSelfOccupied ? 200000 : null,
    principalCap: 150000,
    note: 'Indicative only. Old-regime assumptions. Section 80C is a shared overall cap and Section 24(b) limits depend on property type and tax rules. Consult a tax advisor.'
  };
}
