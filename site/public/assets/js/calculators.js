// Four fully functional calculators. All maths lives in finance.js and is
// covered by scripts/check.js. Results are explicitly indicative.

import { emi, affordability, downPayment, balanceTransfer, prepayment, tenureFromEmi, buyVsRent, homeLoanTaxSaving, formatINR, formatCompactINR } from './finance.js';

const DISCLAIMER = 'Indicative only — not an offer, quote or approval. Actual rates, fees, eligibility and terms depend on lender policy and your profile.';

const TOOLS = {
  emi: {
    title: 'EMI Calculator',
    intro: 'See how amount, rate and tenure shape a monthly payment.',
    controls: [
      { key: 'amount', label: 'Loan amount', min: 100000, max: 50000000, step: 50000, value: 4000000, prefix: '₹', format: formatCompactINR },
      { key: 'rate', label: 'Interest rate (p.a.)', min: 0, max: 20, step: 0.05, value: 8.5, suffix: '%', decimals: 2 },
      { key: 'years', label: 'Tenure', min: 1, max: 30, step: 1, value: 20, suffix: 'yr' }
    ],
    compute: (v) => emi(v.amount, v.rate, Math.round(v.years * 12)),
    render: (r) => ({
      label: 'Estimated monthly EMI',
      value: r.monthly,
      sub: `For ${formatINR(r.principal)} over ${Math.round(r.months / 12)} years at ${r.annualRate}% p.a.`,
      bar: [{ label: 'Principal', value: r.principal, cls: 'principal' }, { label: 'Interest', value: r.totalInterest, cls: 'interest' }],
      rows: [
        ['Principal', formatINR(r.principal)],
        ['Total interest', formatINR(r.totalInterest)],
        ['Total payable', formatINR(r.totalPayable)],
        ['Monthly rate', `${(r.annualRate / 12).toFixed(3)}%`]
      ]
    })
  },
  affordability: {
    title: 'Loan Affordability Calculator',
    intro: 'Estimate a borrowing range using a 50% fixed obligations-to-income reference.',
    controls: [
      { key: 'income', label: 'Monthly income', min: 10000, max: 1000000, step: 5000, value: 150000, prefix: '₹', format: formatCompactINR },
      { key: 'obligations', label: 'Existing monthly EMIs', min: 0, max: 500000, step: 5000, value: 25000, prefix: '₹', format: formatCompactINR },
      { key: 'rate', label: 'Assumed interest rate', min: 0, max: 20, step: 0.05, value: 8.5, suffix: '%', decimals: 2 },
      { key: 'years', label: 'Tenure', min: 1, max: 30, step: 1, value: 20, suffix: 'yr' }
    ],
    compute: (v) => affordability(v.income, v.obligations, v.rate, v.years, 0.5),
    render: (r) => ({
      label: 'Indicative loan capacity',
      value: r.loanAmount,
      sub: `Based on ${formatINR(r.monthlyCapacity)} monthly capacity after existing EMIs.`,
      bar: [{ label: 'Available capacity', value: Math.max(r.monthlyCapacity, 1), cls: 'principal' }, { label: 'Existing EMIs', value: Math.max(r.monthlyObligations, 1), cls: 'interest' }],
      rows: [
        ['Monthly income', formatINR(r.monthlyIncome)],
        ['Existing EMIs', formatINR(r.monthlyObligations)],
        ['50% income reference', formatINR(r.monthlyIncome * 0.5)],
        ['Assumed rate / tenure', `${r.annualRate}% · ${Math.round(r.months / 12)} yr`]
      ],
      alert: r.monthlyCapacity === 0 ? 'Existing EMIs already reach the 50% income reference. Lender assessment may differ.' : ''
    })
  },
  'down-payment': {
    title: 'Down Payment Calculator',
    intro: 'Compare a property value with your contribution and the resulting loan.',
    controls: [
      { key: 'property', label: 'Property value', min: 500000, max: 50000000, step: 100000, value: 8000000, prefix: '₹', format: formatCompactINR },
      { key: 'down', label: 'Down payment', min: 0, max: 50000000, step: 100000, value: 2000000, prefix: '₹', format: formatCompactINR },
      { key: 'rate', label: 'Assumed interest rate', min: 0, max: 20, step: 0.05, value: 8.5, suffix: '%', decimals: 2 },
      { key: 'years', label: 'Tenure', min: 1, max: 30, step: 1, value: 20, suffix: 'yr' }
    ],
    compute: (v) => downPayment(v.property, v.down, v.rate, v.years),
    render: (r) => ({
      label: 'Estimated EMI after down payment',
      value: r.monthly,
      sub: `On a ${formatINR(r.loanAmount)} loan for ${Math.round(r.months / 12)} years.`,
      bar: [{ label: 'Loan amount', value: r.principal, cls: 'principal' }, { label: 'Interest', value: r.totalInterest, cls: 'interest' }],
      rows: [
        ['Property value', formatINR(r.propertyValue)],
        ['Your down payment', `${formatINR(r.downPayment)} (${r.downPercent.toFixed(1)}%)`],
        ['Loan amount', formatINR(r.loanAmount)],
        ['Total interest', formatINR(r.totalInterest)]
      ],
      alert: r.loanAmount === 0 ? 'The down payment covers the full property value; no loan is needed in this scenario.' : ''
    })
  },
  'balance-transfer': {
    title: 'Balance Transfer Calculator',
    intro: 'Compare your current loan with a different rate over the remaining tenure.',
    controls: [
      { key: 'balance', label: 'Outstanding balance', min: 100000, max: 20000000, step: 100000, value: 4000000, prefix: '₹', format: formatCompactINR },
      { key: 'oldRate', label: 'Current rate', min: 6, max: 20, step: 0.05, value: 10.5, suffix: '%', decimals: 2 },
      { key: 'newRate', label: 'Proposed rate', min: 6, max: 20, step: 0.05, value: 8.5, suffix: '%', decimals: 2 },
      { key: 'months', label: 'Remaining months', min: 12, max: 360, step: 12, value: 180, suffix: 'mo' }
    ],
    compute: (v) => balanceTransfer(v.balance, v.oldRate, v.newRate, Math.round(v.months)),
    render: (r) => ({
      label: 'Indicative monthly saving',
      value: r.monthlySaving,
      sub: `New EMI ${formatINR(r.newEmi)} vs current ${formatINR(r.oldEmi)}.`,
      bar: [{ label: 'Current total interest', value: Math.max(r.oldTotalInterest, 1), cls: 'interest' }, { label: 'Proposed total interest', value: Math.max(r.newTotalInterest, 1), cls: 'principal' }],
      rows: [
        ['Outstanding balance', formatINR(r.outstanding)],
        ['Remaining tenure', `${r.months} months`],
        ['Current → proposed rate', `${r.oldRate}% → ${r.newRate}%`],
        ['Total interest difference', formatINR(r.totalInterestSaving)]
      ],
      alert: r.monthlySaving === 0 ? 'The proposed rate is not lower than the current rate, so no indicative monthly saving is shown.' : '',
      note: 'Processing, foreclosure and other charges are not included. Confirm all costs with the lender before deciding.'
    })
  }
,
  prepayment: {
    title: 'Prepayment Calculator',
    intro: 'Estimate how an extra monthly payment can reduce tenure and total interest.',
    controls: [
      { key: 'amount', label: 'Loan amount', min: 100000, max: 50000000, step: 50000, value: 4000000, prefix: '\u20B9', format: formatCompactINR },
      { key: 'rate', label: 'Interest rate (p.a.)', min: 0, max: 20, step: 0.05, value: 8.5, suffix: '%', decimals: 2 },
      { key: 'years', label: 'Remaining tenure', min: 1, max: 30, step: 1, value: 20, suffix: 'yr' },
      { key: 'extra', label: 'Extra monthly payment', min: 0, max: 500000, step: 1000, value: 5000, prefix: '\u20B9', format: formatCompactINR }
    ],
    compute: (v) => prepayment(v.amount, v.rate, v.years, v.extra),
    render: (r) => ({
      label: 'Indicative interest saved',
      value: r.interestSaved,
      sub: r.notAmortizing ? 'The entered payment may not reduce the balance under these assumptions.' : 'Estimated saving from paying ' + formatINR(r.extraMonthly) + ' extra each month.',
      bar: [{ label: 'New total interest', value: Math.max(r.newInterest, 0), cls: 'principal' }, { label: 'Interest saved', value: Math.max(r.interestSaved, 0), cls: 'interest' }],
      rows: [
        ['Original EMI', formatINR(r.originalEmi)],
        ['New monthly payment', formatINR(r.originalEmi + r.extraMonthly)],
        ['Original tenure', Math.round(r.originalMonths / 12) + ' yr (' + r.originalMonths + ' mo)'],
        ['New tenure', Math.round(r.newMonths / 12) + ' yr (' + r.newMonths + ' mo)'],
        ['Time saved', Math.floor(r.monthsSaved / 12) + ' yr ' + (r.monthsSaved % 12) + ' mo']
      ],
      alert: r.extraMonthly === 0 ? 'Add an extra monthly amount to see the prepayment impact.' : (r.notAmortizing ? 'The payment is too low to amortize this loan at the selected rate.' : ''),
      note: 'Prepayment rules, charges and eligibility depend on lender policy and loan type.'
    })
  },
  tenure: {
    title: 'Tenure Calculator',
    intro: 'Estimate how long a loan may take to repay at a chosen EMI.',
    controls: [
      { key: 'amount', label: 'Loan amount', min: 100000, max: 50000000, step: 50000, value: 4000000, prefix: '\u20B9', format: formatCompactINR },
      { key: 'rate', label: 'Interest rate (p.a.)', min: 0, max: 20, step: 0.05, value: 8.5, suffix: '%', decimals: 2 },
      { key: 'emiAmount', label: 'Monthly EMI', min: 1000, max: 1000000, step: 500, value: 35000, prefix: '\u20B9', format: formatCompactINR }
    ],
    compute: (v) => tenureFromEmi(v.amount, v.rate, v.emiAmount),
    render: (r) => ({
      label: 'Estimated tenure',
      value: r.months,
      sub: r.feasible ? (Math.floor(r.months / 12) + ' years ' + (r.months % 12) + ' months at ' + formatINR(r.emi) + '/month.') : (r.reason || 'Enter a valid EMI.'),
      bar: [{ label: 'Principal', value: Math.max(r.principal, 1), cls: 'principal' }, { label: 'Interest', value: Math.max(r.totalInterest, 0), cls: 'interest' }],
      rows: [
        ['Loan amount', formatINR(r.principal)],
        ['Monthly EMI', formatINR(r.emi)],
        ['Interest rate', r.annualRate + '% p.a.'],
        ['Total interest', r.feasible ? formatINR(r.totalInterest) : '\u2014'],
        ['Total payable', r.feasible ? formatINR(r.totalPayable) : '\u2014']
      ],
      alert: r.feasible ? '' : (r.reason || 'EMI is too low for this loan.'),
      note: 'Actual tenure may vary based on lender rounding, rate changes and charges.'
    })
  },
  'buy-vs-rent': {
    title: 'Buy vs Rent Calculator',
    intro: 'Compare indicative buying and renting costs over a chosen horizon. This is not financial advice.',
    controls: [
      { key: 'property', label: 'Property value', min: 500000, max: 50000000, step: 100000, value: 8000000, prefix: '\u20B9', format: formatCompactINR },
      { key: 'down', label: 'Down payment', min: 0, max: 50000000, step: 100000, value: 2000000, prefix: '\u20B9', format: formatCompactINR },
      { key: 'rate', label: 'Loan interest rate', min: 0, max: 20, step: 0.05, value: 8.5, suffix: '%', decimals: 2 },
      { key: 'years', label: 'Loan tenure', min: 1, max: 30, step: 1, value: 20, suffix: 'yr' },
      { key: 'rent', label: 'Monthly rent', min: 1000, max: 500000, step: 1000, value: 25000, prefix: '\u20B9', format: formatCompactINR },
      { key: 'rentGrowth', label: 'Rent increase / year', min: 0, max: 15, step: 0.5, value: 5, suffix: '%', decimals: 1 },
      { key: 'appreciation', label: 'Property appreciation / year', min: -10, max: 20, step: 0.5, value: 5, suffix: '%', decimals: 1 },
      { key: 'horizon', label: 'Comparison horizon', min: 1, max: 30, step: 1, value: 10, suffix: 'yr' }
    ],
    compute: (v) => buyVsRent({ propertyValue: v.property, downPaymentAmount: v.down, annualRate: v.rate, years: v.years, monthlyRent: v.rent, rentGrowthPct: v.rentGrowth, appreciationPct: v.appreciation, horizonYears: v.horizon }),
    render: (r) => ({
      label: r.difference >= 0 ? 'Indicative buying advantage' : 'Indicative renting advantage',
      value: Math.abs(r.difference),
      sub: 'Over ' + r.horizonYears + ' years, based on the assumptions you selected.',
      bar: [{ label: 'Buying net cost', value: Math.max(Math.abs(r.buyingNetCost), 1), cls: 'principal' }, { label: 'Renting net cost', value: Math.max(Math.abs(r.rentingNetCost), 1), cls: 'interest' }],
      rows: [
        ['Estimated EMI', formatINR(r.monthlyEmi)],
        ['Total rent paid', formatINR(r.totalRent)],
        ['Total EMI paid', formatINR(r.totalEmiPaid)],
        ['Outstanding after horizon', formatINR(r.outstandingAfterHorizon)],
        ['Estimated property value', formatINR(r.futurePropertyValue)]
      ],
      alert: 'Assumptions drive this result. Taxes, maintenance, insurance, vacancy, transaction costs and investment returns are not fully modelled.',
      note: 'Indicative comparison only. It is not financial, tax or investment advice.'
    })
  },
  'home-loan-tax-saving': {
    title: 'Home Loan Tax Saving Calculator',
    intro: 'Estimate potential home-loan tax deduction amounts using simple old-regime assumptions.',
    controls: [
      { key: 'interest', label: 'Annual interest paid', min: 0, max: 2000000, step: 5000, value: 300000, prefix: '\u20B9', format: formatCompactINR },
      { key: 'principal', label: 'Annual principal repaid', min: 0, max: 1000000, step: 5000, value: 150000, prefix: '\u20B9', format: formatCompactINR },
      { key: 'occupancy', label: 'Property type', type: 'select', value: 'self', options: [{ value: 'self', label: 'Self-occupied' }, { value: 'letout', label: 'Let-out / other' }] }
    ],
    compute: (v) => homeLoanTaxSaving({ annualInterest: v.interest, annualPrincipal: v.principal, isSelfOccupied: String(v.occupancy) !== 'letout' }),
    render: (r) => ({
      label: 'Indicative total deduction',
      value: r.totalDeduction,
      sub: 'Estimated potential deduction under selected assumptions.',
      bar: [{ label: 'Interest deduction', value: Math.max(r.eligibleInterest, 0), cls: 'principal' }, { label: 'Principal deduction', value: Math.max(r.eligiblePrincipal, 0), cls: 'interest' }],
      rows: [
        ['Annual interest paid', formatINR(r.annualInterest)],
        ['Eligible interest (Sec 24b)', formatINR(r.eligibleInterest)],
        ['Annual principal repaid', formatINR(r.annualPrincipal)],
        ['Eligible principal (80C, indicative)', formatINR(r.eligiblePrincipal)],
        ['Property type', r.isSelfOccupied ? 'Self-occupied' : 'Let-out / other']
      ],
      alert: 'Indicative only. Section 80C is a shared overall cap. Actual eligibility depends on tax regime, property use, possession/construction status and applicable law.',
      note: 'Not tax advice. Confirm with a qualified tax advisor before making decisions.'
    })
  }
};

const animating = new WeakMap();

function setAnimatedNumber(el, value, formatter) {
  if (!el) return;
  const previous = animating.get(el);
  if (previous) cancelAnimationFrame(previous);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Write the correct final value first: the animation is an enhancement, not
  // the only path to the result. If requestAnimationFrame is throttled (for
  // example in a background tab), the number is still accurate.
  const from = Number(el.dataset.value || 0);
  el.dataset.value = String(value);
  el.textContent = formatter(value);
  if (reduced) return;
  const start = performance.now();
  const duration = 480;
  const step = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = formatter(from + (value - from) * eased);
    if (p < 1) animating.set(el, requestAnimationFrame(step));
    else animating.delete(el);
  };
  animating.set(el, requestAnimationFrame(step));
}

function controlMarkup(control) {
  const id = `calc-${control.key}`;
  if (control.type === 'select') {
    const opts = (control.options || []).map((o) => `<option value="${o.value}" ${String(o.value) === String(control.value) ? 'selected' : ''}>${o.label}</option>`).join('');
    return `<div class="control" data-key="${control.key}">
    <div class="control__head">
      <label for="${id}">${control.label}</label>
      <div class="control__value"><select id="${id}" aria-label="${control.label}" style="min-width:160px;padding:8px 10px;border:1px solid var(--line,#d9e1ea);background:#fff;font:inherit;color:inherit;">${opts}</select></div>
    </div>
  </div>`;
  }
  const decimals = control.decimals || 0;
  const formatted = Number(control.value).toFixed(decimals);
  const minLabel = control.format ? control.format(control.min) : `${control.prefix || ''}${control.min}${control.suffix || ''}`;
  const maxLabel = control.format ? control.format(control.max) : `${control.prefix || ''}${control.max}${control.suffix || ''}`;
  return `<div class="control" data-key="${control.key}">
    <div class="control__head">
      <label for="${id}">${control.label}</label>
      <div class="control__value">${control.prefix ? `<span aria-hidden="true">${control.prefix}</span>` : ''}<input id="${id}" type="number" min="${control.min}" max="${control.max}" step="${control.step}" value="${formatted}" inputmode="decimal" aria-label="${control.label}" />${control.suffix ? `<span aria-hidden="true">${control.suffix}</span>` : ''}</div>
    </div>
    <input type="range" min="${control.min}" max="${control.max}" step="${control.step}" value="${control.value}" aria-label="${control.label} slider" />
    <div class="control__scale"><span>${minLabel}</span><span>${maxLabel}</span></div>
  </div>`;
}

function resultMarkup() {
  return `<div class="result__inner">
    <span class="result__label" data-result-label>Estimated monthly EMI</span>
    <strong class="result__value" data-result-value>₹0</strong>
    <p class="result__sub" data-result-sub></p>
    <div class="result__bar" data-result-bar aria-hidden="true"><span class="principal"></span><span class="interest"></span></div>
    <div class="result__legend" data-result-legend></div>
    <div class="result__rows" data-result-rows></div>
    <div class="calc-alert" data-result-alert hidden></div>
    <p class="result__note">${DISCLAIMER} <span data-result-note></span></p>
  </div>`;
}

function updateFill(range) {
  const min = Number(range.min);
  const max = Number(range.max);
  const value = Number(range.value);
  const fill = max === min ? 0 : ((value - min) / (max - min)) * 100;
  range.style.setProperty('--fill', `${fill}%`);
}

export function initCalculators() {
  const controlsMount = document.getElementById('calcControls');
  const resultMount = document.getElementById('calcResult');
  if (!controlsMount || !resultMount) return;

  const ALIASES = { 'tax-saving': 'home-loan-tax-saving' };
  const requestedRaw = document.body.dataset.calc || new URLSearchParams(window.location.search).get('tool') || 'emi';
  const requested = ALIASES[requestedRaw] || requestedRaw;
  const tool = TOOLS[requested] ? requested : 'emi';
  document.body.dataset.calc = tool;
  const config = TOOLS[tool];
  controlsMount.innerHTML = config.controls.map(controlMarkup).join('');
  resultMount.innerHTML = resultMarkup();

  const title = document.getElementById('calcWidgetTitle');
  const intro = document.getElementById('calcWidgetIntro');
  if (title) title.textContent = config.title;
  if (intro) intro.textContent = config.intro;

  const state = Object.fromEntries(config.controls.map((c) => [c.key, c.value]));
  const ranges = new Map();
  const numbers = new Map();

  config.controls.forEach((control) => {
    const wrap = controlsMount.querySelector(`[data-key="${control.key}"]`);
    if (control.type === 'select') {
      const select = wrap.querySelector('select');
      if (select) {
        select.addEventListener('change', () => { state[control.key] = select.value; render(); });
      }
      return;
    }
    const range = wrap.querySelector('input[type="range"]');
    const number = wrap.querySelector('input[type="number"]');
    ranges.set(control.key, range);
    numbers.set(control.key, number);
    updateFill(range);

    range.addEventListener('input', () => {
      const value = Number(range.value);
      state[control.key] = value;
      number.value = value.toFixed(control.decimals || 0);
      updateFill(range);
      render();
    });

    number.addEventListener('input', () => {
      const raw = Number(number.value);
      if (!Number.isFinite(raw)) return;
      const value = Math.min(control.max, Math.max(control.min, raw));
      state[control.key] = value;
      range.value = String(value);
      updateFill(range);
      render();
    });
    number.addEventListener('blur', () => {
      number.value = Number(state[control.key]).toFixed(control.decimals || 0);
    });
  });

  function render() {
    const result = config.render(config.compute(state));
    const valueEl = resultMount.querySelector('[data-result-value]');
    setAnimatedNumber(valueEl, result.value, formatINR);
    resultMount.querySelector('[data-result-label]').textContent = result.label;
    resultMount.querySelector('[data-result-sub]').textContent = result.sub;

    const bar = resultMount.querySelector('[data-result-bar]');
    bar.innerHTML = '';
    const total = result.bar.reduce((sum, item) => sum + item.value, 0) || 1;
    result.bar.forEach((item) => {
      const span = document.createElement('span');
      span.className = item.cls;
      span.style.width = `${(item.value / total) * 100}%`;
      bar.appendChild(span);
    });
    resultMount.querySelector('[data-result-legend]').innerHTML = result.bar
      .map((item) => `<span class="${item.cls === 'interest' ? 'interest-key' : ''}"><i></i>${item.label}: ${formatINR(item.value)}</span>`)
      .join('');
    resultMount.querySelector('[data-result-rows]').innerHTML = result.rows
      .map(([label, value]) => `<div class="result__row"><span>${label}</span><strong>${value}</strong></div>`)
      .join('');
    const alert = resultMount.querySelector('[data-result-alert]');
    alert.hidden = !result.alert;
    alert.textContent = result.alert || '';
    resultMount.querySelector('[data-result-note]').textContent = result.note || '';
  }

  render();
}

export const calculatorTools = Object.keys(TOOLS);
