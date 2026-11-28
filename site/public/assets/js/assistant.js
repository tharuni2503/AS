// AS Financial AI — FRONTEND-ONLY knowledge assistant.
// No API calls, no keys, no personal data collection. Answers are assembled
// exclusively from the published content in content.js. Clearly labelled offline.

import { BUSINESS, PRODUCTS, FAQS, DOCUMENTS, ABOUT, LEGAL } from './content.js';

const SUGGESTIONS = [
  'Home loan documents',
  'How is EMI calculated?',
  'Balance transfer',
  'Low CIBIL or no ITR',
  'Contact details'
];

const escape = (value) => String(value).replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

const link = (href, label) => `<a href="${href}">${escape(label)}</a>`;

const productAnswer = (product) => {
  const list = product.bullets.map((item) => `<li>${escape(item)}</li>`).join('');
  return `<strong>${escape(product.title)}</strong> — ${escape(product.tag)}.<br>Published use cases: <ul>${list}</ul>${escape(product.disclaimer)} ${link(`loan-detail.html?product=${product.slug}`, 'Read the full product note')}.`;
};

const rules = [
  {
    test: /\b(hello|hi|hey|namaste|start)\b/i,
    answer: () => `Hello. I can explain products, documents, EMIs, balance transfers and contact details using published information only. Try one of the suggestions below, or ${link('contact.html#enquiry', 'send an enquiry')} for a human advisor.`
  },
  {
    test: /\b(documents?|papers?|checklist|itr|cibil|salary|kyc|aadhaar|pan)\b/i,
    answer: (q) => {
      const lowScore = /\b(low|cibil|no itr|without itr|deviation)\b/i.test(q);
      if (lowScore) {
        const faq = FAQS.find((f) => /low CIBIL/i.test(f.question));
        return `${escape(faq.answer)} ${link('loans.html#profiles', 'Specialised profiles')} · ${link('contact.html#enquiry', 'Discuss your profile')}.`;
      }
      const items = DOCUMENTS.categories.map((c) => `<li><strong>${escape(c.title)}:</strong> ${escape(c.items.join(', '))}</li>`).join('');
      return `Documents commonly discussed at the first stage: <ul>${items}</ul><br>${escape(DOCUMENTS.initialDiscussion.disclaimer)} ${link('guides.html', 'See the published guides')}.`;
    }
  },
  {
    test: /\b(emi|calculate|calculator|affordab|down payment|monthly payment|interest)\b/i,
    answer: (q) => {
      if (/afford/i.test(q)) return `The affordability calculator uses a 50% fixed-obligations-to-income reference and your chosen rate and tenure. Results are indicative. ${link('calculator.html?tool=affordability', 'Open the affordability calculator')}.`;
      if (/down payment/i.test(q)) return `Enter property value, your contribution, rate and tenure to see an indicative EMI on the balance. ${link('calculator.html?tool=down-payment', 'Open the down payment calculator')}.`;
      return `EMI is calculated as P × r × (1+r)ⁿ ÷ ((1+r)ⁿ − 1), where r is the monthly rate and n the number of months. Try the ${link('calculator.html?tool=emi', 'EMI calculator')} or ${link('guides.html', 'read the EMI guide')}. Indicative only; actual terms depend on the lender.`;
    }
  },
  {
    test: /\b(balance transfer|top.?up|switch|existing loan)\b/i,
    answer: () => {
      const faq = FAQS.find((f) => /balance transfer/i.test(f.question));
      const guide = 'when-a-balance-transfer-may-be-worth-considering';
      return `For a transfer, compare rate difference, remaining tenure and all applicable charges before deciding. ${link('calculator.html?tool=balance-transfer', 'Compare with the balance transfer calculator')} · ${link(`guide.html?guide=${guide}`, 'Read the balance transfer guide')}. ${faq ? `<br><br>${escape(faq.question)}: ${escape(faq.answer)}` : ''}`;
    }
  },
  {
    test: /\b(eligib|approval|approve|credit score|timeline|how long|process|after i submit|fee|charge|consultation)\b/i,
    answer: () => {
      const matched = FAQS.filter((f) => /fee|credit score|approval and disbursal|submit an enquiry|first consultation|process usually/i.test(f.question)).slice(0, 3);
      return matched.map((f) => `<strong>${escape(f.question)}</strong><br>${escape(f.answer)}`).join('<br><br>') + `<br><br>${link('contact.html#enquiry', 'Ask an advisor')}.`;
    }
  },
  {
    test: /\b(contact|phone|call|whatsapp|email|address|visit|hours|location|map)\b/i,
    answer: () => `${escape(BUSINESS.name)}<br>Phone: ${link(BUSINESS.phoneHref, BUSINESS.phoneDisplay)}<br>WhatsApp: ${link(BUSINESS.whatsapp, 'Message us')}<br>Email: ${link(`mailto:${BUSINESS.email}`, BUSINESS.email)}<br>Address: ${escape(BUSINESS.address)}<br>Hours: ${escape(BUSINESS.hours)} ${link(BUSINESS.mapsUrl, 'View on Google Maps')}.`
  },
  {
    test: /\b(about|who are you|mission|why|trust|facilitator|lend)\b/i,
    answer: () => `${escape(ABOUT.mission)}<br><br>${escape(ABOUT.difference)}<br><br>${escape(LEGAL.terms.facilitatorDisclosure)} ${link('about.html', 'More about us')}.`
  },
  {
    test: /\b(insurance|gold|instant|doctor|education|plot|land|car|two.?wheeler|business|personal|mortgage|home loan|lap)\b/i,
    answer: (q) => {
      const normalized = q.toLowerCase();
      const match = PRODUCTS.find((p) => normalized.includes(p.shortTitle.toLowerCase().split(/[\s/]/)[0]));
      return match ? productAnswer(match) : `We facilitate ${PRODUCTS.length} published product categories. ${link('loans.html', 'Browse all loan products')} or ${link('contact.html#enquiry', 'ask an advisor')}.`;
    }
  },
  {
    test: /\b(lender|bank|nbfc|hfc|partner)\b/i,
    answer: () => `The published directory has ${PRODUCTS.length ? '37' : '0'} lenders across public sector banks, private banks and NBFCs/HFCs. ${link('lenders.html', 'Open the lender directory')}. Rates and terms are indicative and subject to each lender's policy.`
  }
];

function answer(question) {
  const q = String(question || '').trim();
  const rule = rules.find((entry) => entry.test.test(q));
  if (rule) return rule.answer(q);
  return `I don't have a published answer for that in my offline knowledge base. For a personalised response, call ${link(BUSINESS.phoneHref, BUSINESS.phoneDisplay)} or ${link('contact.html#enquiry', 'submit an enquiry')}. I am a frontend assistant — not a live AI service and not a lending decision.`;
}

function addMessage(log, html, type) {
  const node = document.createElement('div');
  node.className = `msg msg--${type}`;
  node.innerHTML = html;
  log.appendChild(node);
  log.scrollTop = log.scrollHeight;
}

export function initAssistant() {
  const panel = document.getElementById('assistantPanel');
  if (!panel) return;
  const toggle = document.querySelector('.assistant-toggle');
  const close = document.getElementById('assistantClose');
  const log = document.getElementById('assistantLog');
  const form = document.getElementById('assistantForm');
  const input = document.getElementById('assistantInput');
  const suggestions = document.getElementById('assistantSuggestions');

  suggestions.innerHTML = SUGGESTIONS.map((s) => `<button type="button">${escape(s)}</button>`).join('');

  const setOpen = (open) => {
    document.body.classList.toggle('assistant-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    panel.setAttribute('aria-hidden', String(!open));
    panel.inert = !open;
    if (!open) toggle?.focus();
    else input?.focus();
  };

  toggle?.addEventListener('click', () => setOpen(!document.body.classList.contains('assistant-open')));
  close?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('assistant-open')) setOpen(false);
  });
  suggestions.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    input.value = button.textContent;
    form.requestSubmit();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    addMessage(log, escape(question), 'user');
    addMessage(log, answer(question), 'bot');
    input.value = '';
    input.focus();
  });
}
