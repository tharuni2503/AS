# AI assistant — frontend-only behaviour

## What it is

The `Ask AI` button opens a small assistant panel on every page. It is a **frontend-only, offline knowledge assistant**:

- It has no backend endpoint.
- It uses no API key, model credential or third-party AI service.
- It sends no question or personal data anywhere.
- It stores no conversation history; messages live only in the current page DOM.

The panel header says “Frontend knowledge assistant” and the visible note says answers come only from this website's published information.

## How answers are produced

`public/assets/js/assistant.js` contains a small ordered rule set. Each rule matches keywords such as documents, EMI, balance transfer, eligibility, contact, about and individual product names. Answers are assembled from the same `content.js` module used to render the rest of the site, so the assistant cannot invent a rate, a product or a policy.

Examples:

- “Home loan documents” returns the published first-stage document checklist.
- “How is EMI calculated?” returns the standard formula and links to the EMI calculator.
- “Low CIBIL or no ITR” returns the published FAQ answer and links to specialised profiles.
- “Contact details” returns the published phone, WhatsApp, email, address and hours.
- Anything unmatched returns an honest fallback: no published answer is available, with links to call or submit an enquiry.

Every substantive answer includes a link to the relevant real page or action. The assistant never claims to approve a loan or make a lending decision.

## Why this approach

The requirement was a useful assistant with no server-side AI, no keys and no invented answers. A deterministic offline knowledge base satisfies that while remaining fully functional on a static deployment. If a real AI service is added later, it must be opt-in, clearly labelled, and must still never present generated figures as offers or approvals.
