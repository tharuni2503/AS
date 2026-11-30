# AI assistant — site guide behaviour

## What it is

The `Ask AI` button opens a website guide on every page. It answers from the published content used across the site — loan products, lenders, guides, calculators, FAQs, company information, policies and contact details.

- It has no backend endpoint.
- It uses no API key, model credential or third-party AI service.
- It sends no question or personal data anywhere.
- It stores no conversation history; messages live only in the current page DOM.
- It does not show an “offline assistant” warning. If it cannot find a published answer, it asks the visitor to call or submit an enquiry.

## How answers are produced

`public/assets/js/assistant.js` builds a searchable index from `content.js`. Entries cover every published page area: all 12 loan products, 37 lender profiles, all guides and FAQs, documents, calculators, special profiles, about/contact details, testimonials, privacy and terms. Questions are matched with phrase and term scoring; the response links to the relevant page(s).

Examples:

- “Home loan documents” returns the published checklist and product documents.
- “How is EMI calculated?” returns the reducing-balance formula and links to the tools.
- “Low CIBIL or no ITR” returns the published FAQ answer and special-profile links.
- “SBI rate” returns the published indicative SBI profile details.
- “Privacy policy” returns the published privacy summaries.
- Anything unmatched returns a contact-first fallback with phone and enquiry links.

Every substantive answer includes links to real pages. The assistant never claims to approve a loan or make a lending decision. Personal questions such as eligibility or guaranteed rates always route back to an advisor.

## Why this approach

The site remains static, fast and functional without keys or external AI services. If a real AI service is added later, it must be opt-in, clearly labelled and must still never present generated figures as offers or approvals.
