// AS Financial site guide — answers questions from the published website content.
// Everything is assembled locally from content.js. Unknown questions are routed
// to a human advisor instead of being guessed.

import {
  BUSINESS, PRODUCTS, SPECIAL_PROFILES, PROFILE_DISCLAIMER, LENDERS,
  LENDER_CATEGORIES, LENDER_PRODUCT_LABELS, LENDER_DISCLAIMER, TESTIMONIALS,
  FAQS, GUIDES, ABOUT, DOCUMENTS, FORM, LEGAL
} from './content.js';

const SUGGESTIONS = [
  'Loan products',
  'Documents needed',
  'EMI calculator',
  'Lender directory',
  'How it works',
  'Contact details'
];

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

const link = (href, label) => {
  const external = /^https?:\/\//i.test(href);
  return `<a href="${escape(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(label)}</a>`;
};

const list = (items) => `<ul>${items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`;

const STOP_WORDS = new Set([
  'a', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'can', 'do',
  'does', 'for', 'from', 'get', 'give', 'how', 'i', 'if', 'in', 'is', 'it',
  'me', 'my', 'no', 'of', 'on', 'or', 'our', 'please', 'show', 'tell', 'that',
  'the', 'this', 'to', 'us', 'was', 'what', 'when', 'where', 'which', 'who',
  'why', 'will', 'with', 'would', 'you', 'your'
]);

const normalize = (value) => String(value ?? '')
  .toLowerCase()
  .replace(/[’']/g, '')
  .replace(/[^a-z0-9\s-]/g, ' ')
  .replace(/-/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const stem = (word) => {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
};

const tokenize = (value) => normalize(value)
  .split(' ')
  .filter((word) => word && !STOP_WORDS.has(word))
  .map(stem);

const entry = (title, phrases, answer, href) => {
  const cleanPhrases = [...new Set(phrases.map(normalize).filter(Boolean))];
  const tokens = new Set(tokenize([title, ...phrases].join(' ')));
  return { title, phrases: cleanPhrases, tokens, answer, href };
};

const productAnswer = (product) => {
  const documents = product.documents.map((group) => `${group.title}: ${group.items.join(', ')}`);
  return `<strong>${escape(product.title)}</strong> — ${escape(product.tag)}. ${escape(product.description)}.<br><br>Common uses:${list(product.bullets)}<br>Typical documents discussed:${list(documents)}<br>${escape(product.disclaimer)} ${link(`loan-detail.html?product=${product.slug}`, 'Read the full product note')}.`;
};

const lenderAnswer = (lender) => {
  const category = LENDER_CATEGORIES[lender.category] || lender.category;
  const products = lender.products.map((key) => LENDER_PRODUCT_LABELS[key] || key);
  return `<strong>${escape(lender.name)}</strong> is listed under ${escape(category)}. The directory shows an indicative rate range of ${escape(lender.rate)}, tenure ${escape(lender.tenure)}, and amount ${escape(lender.amount)}.<br><br>Published notes:${list(lender.benefits)}<br>Products listed:${list(products)}<br>${escape(lender.fee)} · ${escape(LENDER_DISCLAIMER)} ${link(`lender-detail.html?lender=${lender.slug}`, 'View lender profile')}.`;
};

const guideAnswer = (guide) => `<strong>${escape(guide.title)}</strong> — ${escape(guide.excerpt)} ${link(`guide.html?guide=${guide.slug}`, 'Read the guide')}.`;

const faqHref = (faq) => (faq.source === 'contact.html'
  ? 'contact.html#contactFaqTitle'
  : 'index.html#faqTitle');

const FORM_NOTE = `${BUSINESS.contactNotes[4]} ${ABOUT.promise}`;

const ENTRIES = [
  entry(
    'AS Financial Services and Solutions',
    ['about us', 'who are you', 'what do you do', 'company', 'homepage', 'trusted solutions', 'loan facilitator', 'hyderabad', 'mission', 'our difference'],
    `${escape(BUSINESS.displayName)} is a Hyderabad-based loan facilitation and guidance service. ${escape(ABOUT.mission)} ${escape(ABOUT.difference)} ${escape(LEGAL.terms.facilitatorDisclosure)} ${link('about.html', 'About us')} · ${link('contact.html#enquiry', 'Talk to an advisor')}.`,
    'about.html'
  ),
  entry(
    'How the loan journey works',
    ['how it works', 'process', 'journey', 'steps', 'how it connects', 'after i submit', 'application assistance', 'share your requirement', 'receive application assistance'],
    `The published journey has five steps:${list([
      'Share your requirement — tell us what you are planning and your basic income profile.',
      'Explore suitable options — we explain possible lender options and typical documents.',
      'Prepare your documents — if you proceed, we share a tailored checklist and next steps.',
      'Receive application assistance — we coordinate documentation with the relevant lender.',
      'Move towards closure — timelines and outcomes depend on lender policy and your profile.'
    ])}${link('exploded.html', 'See how it connects')} · ${link('contact.html#enquiry', 'Begin the conversation')}.`,
    'exploded.html'
  ),
  entry(
    'Loan products',
    ['loan products', 'types of loans', 'what loans do you arrange', 'all products', 'offerings', 'finance options'],
    `The site publishes ${PRODUCTS.length} loan and service categories. You can browse them individually:${list(PRODUCTS.map((product) => product.title))}${link('loans.html', 'Explore all loan products')} or ${link('contact.html#enquiry', 'discuss your requirement')}.`,
    'loans.html'
  ),
  ...PRODUCTS.map((product) => entry(
    product.title,
    [
      product.title, product.shortTitle, product.tag, product.description,
      ...product.bullets, ...product.points, product.slug,
      'loan', 'product', 'finance', 'eligibility', 'documents'
    ],
    productAnswer(product),
    `loan-detail.html?product=${product.slug}`
  )),
  entry(
    'Specialised loan profiles',
    ['special profiles', 'specialised profiles', 'cash salary', 'without itr', 'no itr', 'cibil', 'credit score', 'deviations', 'gramakantam', 'go 111', 'single document', 'sale deed', 'agriculture', 'leased rental', 'notary', 'technical deviations', 'plan permissions'],
    `The site lists specialised profiles for cases that need a closer look:${list(SPECIAL_PROFILES.map((profile) => profile.name))}<br><br>${escape(PROFILE_DISCLAIMER)} ${link('loans.html#profiles', 'See specialised profiles')} · ${link('contact.html#enquiry', 'Discuss your profile')}.`,
    'loans.html#profiles'
  ),
  entry(
    'Documents commonly needed',
    ['documents', 'papers', 'checklist', 'kyc', 'aadhaar', 'pan', 'salary slips', 'form 16', 'bank statements', 'property papers', 'business proof', 'gst', 'udyam', 'first discussion'],
    `At the first stage these are the document groups usually discussed:${list(DOCUMENTS.categories.map((group) => `${group.title}: ${group.items.join(', ')}`))}<br><br>${escape(DOCUMENTS.initialDiscussion.disclaimer)} ${link('loans.html#docsTitle', 'See the document checklist')}.`,
    'loans.html#docsTitle'
  ),
  ...FAQS.map((faq) => entry(
    faq.question,
    [faq.question, faq.answer.replace(/<[^>]+>/g, '')],
    `${escape(faq.answer)} ${link(faqHref(faq), 'See this answer on the site')}.`,
    faqHref(faq)
  )),
  entry(
    'Lender directory',
    ['lender directory', 'lenders', 'banks', 'nbfc', 'hfc', 'partners', 'lending partners', 'public sector', 'private banks', 'indicative rates', 'interest rate range'],
    `The published directory has ${LENDERS.length} lenders across ${Object.values(LENDER_CATEGORIES).join(', ')}. Each profile shows indicative rates, tenure, amount, fees and product notes. Rates and terms are subject to each lender's policy. ${link('lenders.html', 'Open the lender directory')} · ${link('contact.html#enquiry', 'Ask an advisor')}.`,
    'lenders.html'
  ),
  ...Object.entries(LENDER_CATEGORIES).map(([key, label]) => entry(
    `${label} lenders`,
    [label, key, 'lender category', 'psu banks', 'nbfc companies', 'housing finance companies'],
    `The site lists ${LENDERS.filter((lender) => lender.category === key).length} lenders under ${escape(label)}. ${link(`lenders.html?category=${key}`, `View ${label}`)}. ${escape(LENDER_DISCLAIMER)}`,
    `lenders.html?category=${key}`
  )),
  ...LENDERS.map((lender) => entry(
    lender.name,
    [lender.name, lender.category, 'lender', 'bank', 'nbfc', 'rate', 'interest'],
    lenderAnswer(lender),
    `lender-detail.html?lender=${lender.slug}`
  )),
  entry(
    'EMI calculator',
    ['emi', 'monthly payment', 'calculate emi', 'interest', 'tenure', 'reducing balance', 'how is emi calculated'],
    `EMI is a monthly payment estimated with the reducing-balance formula: P × r × (1+r)ⁿ ÷ ((1+r)ⁿ − 1), where r is the monthly rate and n is the number of months. A zero-rate case divides the principal evenly across months. ${link('calculator.html?tool=emi', 'Open the EMI calculator')}. Figures are indicative, not a loan offer.`,
    'calculator.html?tool=emi'
  ),
  entry(
    'Affordability calculator',
    ['affordability', 'how much can i borrow', 'borrowing capacity', 'income', 'obligations', 'emi affordability'],
    `The affordability tool estimates monthly capacity as 50% of income less existing EMIs, then converts that into a loan amount at your chosen rate and tenure. Lender assessment may differ. ${link('calculator.html?tool=affordability', 'Open the affordability calculator')}.`,
    'calculator.html?tool=affordability'
  ),
  entry(
    'Down payment calculator',
    ['down payment', 'contribution', 'property value', 'loan balance', 'upfront payment'],
    `Enter property value, your contribution, rate and tenure to see an indicative EMI on the balance. ${link('calculator.html?tool=down-payment', 'Open the down payment calculator')}.`,
    'calculator.html?tool=down-payment'
  ),
  entry(
    'Balance transfer calculator',
    ['balance transfer calculator', 'compare rate', 'switch loan', 'existing loan', 'remaining tenure', 'transfer savings'],
    `The balance transfer tool compares a proposed rate with your current loan over the remaining tenure. Compare rate difference, processing or foreclosure charges and total savings before switching. ${link('calculator.html?tool=balance-transfer', 'Open the balance transfer calculator')}.`,
    'calculator.html?tool=balance-transfer'
  ),
  entry(
    'Calculators',
    ['calculators', 'calculator tools', 'financial intelligence', 'numbers', 'estimate'],
    `There are four published tools: EMI, affordability, down payment and balance transfer. Every figure is an illustration, not a rate quote or approval. ${link('calculators.html', 'See all calculators')}.`,
    'calculators.html'
  ),
  ...GUIDES.map((guide) => entry(
    guide.title,
    [guide.title, guide.category, 'guide', `${guide.category} guide`, guide.excerpt, ...guide.body.map((block) => block.text)],
    guideAnswer(guide),
    `guide.html?guide=${guide.slug}`
  )),
  entry(
    'Guides and insights',
    ['guides', 'articles', 'insights', 'read before you decide', 'financial guidance'],
    `The site publishes guides on documents, credit profile, balance transfer, EMI cost, prepayment, business loans and credit health. ${link('guides.html', 'Browse all guides')}.`,
    'guides.html'
  ),
  entry(
    'About our reach',
    ['reach', 'nri', 'overseas education', 'across india', 'local advice', 'hyderabad office', 'india'],
    `${escape(ABOUT.reach)}. ${escape(ABOUT.promise)} ${link('about.html', 'More about AS Financial')}.`,
    'about.html'
  ),
  entry(
    'Contact details and office hours',
    ['contact', 'phone', 'call', 'whatsapp', 'email', 'address', 'visit', 'office', 'hours', 'location', 'map', 'medipalli', 'hyderabad', 'directions'],
    `${escape(BUSINESS.name)}<br>Phone: ${link(BUSINESS.phoneHref, BUSINESS.phoneDisplay)}<br>WhatsApp: ${link(BUSINESS.whatsapp, 'Message us')}<br>Email: ${link(`mailto:${BUSINESS.email}`, BUSINESS.email)}<br>Address: ${escape(BUSINESS.address)}<br>Hours: ${escape(BUSINESS.hours)} ${link(BUSINESS.mapsUrl, 'View on Google Maps')} · ${link('contact.html#enquiry', 'Send an enquiry')}.`,
    'contact.html'
  ),
  entry(
    'Enquiry form',
    ['apply now', 'enquiry', 'contact form', 'submit details', 'request a call', 'what information do you need', 'consultation'],
    `The enquiry form asks for your name, mobile number, email, product of interest, loan amount, employment profile (${escape(FORM.employment.join(', '))}), city and an optional message. ${escape(FORM_NOTE)} ${link('contact.html#enquiry', 'Open the enquiry form')}.`,
    'contact.html#enquiry'
  ),
  entry(
    'Customer reviews',
    ['reviews', 'testimonials', 'google reviews', 'customer feedback', 'experience'],
    (() => {
      const count = Array.isArray(TESTIMONIALS) ? TESTIMONIALS.filter((item) => item && item.quote).length : 0;
      const first = count ? TESTIMONIALS.find((item) => item && item.quote) : null;
      const quote = first ? ` One reviewer wrote: ${escape(first.quote)}` : '';
      const lead = count ? `The homepage publishes ${count} customer review${count === 1 ? '' : 's'}${count === 3 ? ' covering personal loans, home loans and financial guidance' : ''}.` : 'Customer reviews are published on the homepage when available.';
      return `${lead}${quote} ${link('index.html#voicesTitle', 'Read the published reviews')}.`;
    })(),
    'index.html#voicesTitle'
  ),
  entry(
    'Privacy policy',
    ['privacy', 'personal information', 'data', 'analytics', 'consent', 'sharing', 'delete information', 'security'],
    `${LEGAL.privacy.sections.slice(0, 5).map((section) => `<strong>${escape(section.title.replace(/^\d+\.\s*/, ''))}</strong> — ${escape(section.summary)}`).join('<br><br>')}<br><br>${link('privacy-policy.html', 'Read the full privacy policy')}.`,
    'privacy-policy.html'
  ),
  entry(
    'Terms of use',
    ['terms', 'terms and conditions', 'conditions of use', 'conditions', 'facilitator', 'not a lender', 'guarantee', 'accuracy', 'liability', 'third party links'],
    `${escape(LEGAL.terms.facilitatorDisclosure)}<br><br>${LEGAL.terms.sections.slice(1, 4).map((section) => `<strong>${escape(section.title.replace(/^\d+\.\s*/, ''))}</strong> — ${escape(section.summary)}`).join('<br><br>')}<br><br>${link('terms-of-use.html', 'Read the full terms')}.`,
    'terms-of-use.html'
  ),
  entry(
    'Admin portal',
    ['admin', 'staff login', 'dashboard', 'login'],
    `The admin portal is for AS Financial staff. Customers should use the enquiry form or contact details instead. ${link('contact.html#enquiry', 'Send an enquiry')} · ${link('admin.html', 'Open admin portal')}.`,
    'admin.html'
  )
];

const DOC_FREQUENCY = {};
ENTRIES.forEach((item) => item.tokens.forEach((token) => {
  DOC_FREQUENCY[token] = (DOC_FREQUENCY[token] || 0) + 1;
}));

const IDF = Object.fromEntries(Object.entries(DOC_FREQUENCY).map(([token, count]) => [
  token, Math.log(1 + ENTRIES.length / count)
]));

const GENERIC_PHRASES = new Set([
  'about', 'bank', 'calculator', 'company', 'contact', 'documents', 'estimate',
  'finance', 'guide', 'hfc', 'hyderabad', 'interest', 'lender', 'loan', 'mission',
  'nbfc', 'numbers', 'policy', 'product', 'rate', 'steps'
]);

const scoreEntry = (item, normalizedQuestion, tokens) => {
  let score = 0;
  const matched = [];
  tokens.forEach((token) => {
    if (item.tokens.has(token)) {
      matched.push(token);
      score += IDF[token] || 1;
    }
  });

  let phraseBoost = 0;
  item.phrases.forEach((phrase) => {
    if (!phrase || phrase.length < 3 || GENERIC_PHRASES.has(phrase)) return;
    if (normalizedQuestion === phrase) phraseBoost += 14;
    else if (normalizedQuestion.includes(phrase)) phraseBoost += 9 + Math.min(phrase.split(' ').length, 4);
    else if (phrase.includes(normalizedQuestion) && normalizedQuestion.length >= 4) phraseBoost += 4;
  });
  score += phraseBoost;

  if (!phraseBoost && matched.length === 1 && (IDF[matched[0]] || 1) < 4.4) return 0;
  return score;
};

const sourceLinks = (items, heading) => {
  const unique = [...new Map(items.map((item) => [item.href, item])).values()];
  return `<div class="msg__sources"><span>${escape(heading)}:</span>${unique.map((item) => link(item.href, item.title)).join('')}</div>`;
};

const greeting = () => `Hello. I can answer questions using everything published on this website — loan products, lenders, documents, calculators, guides, company details, policies and contact information. Try a suggestion below, or ${link('contact.html#enquiry', 'send an enquiry')} for a personal answer.`;

const noAnswer = () => `I couldn't find a clear answer for that on this website. Please call ${link(BUSINESS.phoneHref, BUSINESS.phoneDisplay)} or ${link('contact.html#enquiry', 'send an enquiry')} and an advisor will help you directly.`;

const personalNote = (normalizedQuestion) => {
  if (!/\b(i|my|me|am|will|can)\b/.test(normalizedQuestion)) return '';
  return `<br><br>For an answer based on your profile, ${link('contact.html#enquiry', 'send an enquiry')} or call ${link(BUSINESS.phoneHref, BUSINESS.phoneDisplay)}.`;
};

function answer(question) {
  const raw = String(question || '').trim();
  const normalizedQuestion = normalize(raw);
  if (!normalizedQuestion) return greeting();

  if (/\b(hello|hi|hey|namaste|start)\b/.test(normalizedQuestion) && normalizedQuestion.split(' ').length <= 4) {
    return greeting();
  }

  const tokens = tokenize(raw);

  const scored = ENTRIES
    .map((item) => ({ item, score: scoreEntry(item, normalizedQuestion, tokens) }))
    .filter(({ score }) => score >= 3.2)
    .sort((a, b) => b.score - a.score);

  if (!scored.length) return noAnswer();

  const best = scored[0].item;
  const related = scored.slice(1)
    .filter(({ item }) => item.href !== best.href)
    .slice(0, 2)
    .map(({ item }) => item);

  return `${best.answer}${sourceLinks([best, ...related], 'Related on this site')}${personalNote(normalizedQuestion)}`;
}

function addMessage(log, html, type) {
  const node = document.createElement('div');
  node.className = `msg msg--${type}`;
  node.innerHTML = html;
  log.appendChild(node);
  log.scrollTop = log.scrollHeight;
}

function getAssistantEls() {
  return {
    panel: document.getElementById('assistantPanel'),
    toggle: document.querySelector('.assistant-toggle'),
    close: document.getElementById('assistantClose'),
    log: document.getElementById('assistantLog'),
    form: document.getElementById('assistantForm'),
    input: document.getElementById('assistantInput'),
    suggestions: document.getElementById('assistantSuggestions')
  };
}

function setAssistantOpen(open) {
  const { panel, toggle, input } = getAssistantEls();
  if (!panel) return;
  document.body.classList.toggle('assistant-open', open);
  toggle?.setAttribute('aria-expanded', String(open));
  toggle?.setAttribute('aria-label', open ? 'Close AI assistant' : 'Ask AI');
  panel.setAttribute('aria-hidden', String(!open));
  panel.inert = !open;
  if (!open) toggle?.focus();
  else input?.focus();
}

export function initAssistant() {
  const { panel, suggestions } = getAssistantEls();
  if (!panel) return;
  if (suggestions && !suggestions.dataset.ready) {
    suggestions.innerHTML = SUGGESTIONS.map((text) => `<button type="button">${escape(text)}</button>`).join('');
    suggestions.dataset.ready = 'true';
  }
  setAssistantOpen(document.body.classList.contains('assistant-open'));

  if (document.documentElement.dataset.assistantBound === 'true') return;
  document.documentElement.dataset.assistantBound = 'true';

  document.addEventListener('click', (event) => {
    if (event.target.closest('.assistant-toggle')) {
      event.preventDefault();
      setAssistantOpen(!document.body.classList.contains('assistant-open'));
      return;
    }
    if (event.target.closest('#assistantClose')) {
      event.preventDefault();
      setAssistantOpen(false);
      return;
    }
    const suggestionBtn = event.target.closest('#assistantSuggestions button');
    if (suggestionBtn) {
      const { input, form } = getAssistantEls();
      if (input) input.value = suggestionBtn.textContent || '';
      form?.requestSubmit();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('assistant-open')) setAssistantOpen(false);
  });

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form || form.id !== 'assistantForm') return;
    event.preventDefault();
    const { input, log } = getAssistantEls();
    const question = (input?.value || '').trim();
    if (!question) return;
    if (log) {
      addMessage(log, escape(question), 'user');
      addMessage(log, answer(question), 'bot');
    }
    if (input) { input.value = ''; input.focus(); }
  });
}
