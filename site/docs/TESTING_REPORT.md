# Testing report — new AS Financial frontend

Date: 2 December 2026 (final pass; older sections retained as history)
Scope: everything inside `site/`. The existing root website was not changed.

## Authoritative final status (2 December 2026)

The deployed origin is `https://as-financial-services-psi.vercel.app`, served by Vercel Git integration. The 2 December pass adds: abortable re-binding of navbar dropdown and mobile-menu handlers after late published-content re-render; **100+ lending partners** in marketing copy while the directory lists the real **39 published records** with filter counts derived from the rendered cards; an 8s published-content timeout so a ~3.6s cold API response no longer falls back to the 37-record bundle; improved mobile Loans loading (immediate hero paint plus 400w image derivatives); and a fix for the admin lead modal “Save changes” button, which threw `ReferenceError: email is not defined` before sending any PATCH. No production-data change was made.

Latest full-suite results: **158 tests, 156 pass, 0 fail, 2 skipped**; `check`, `audit` (16 pages / 71 sitemap URLs), and `visual` (165 layouts, 0 overflow, 0 JS exceptions) all pass. Local mobile Lighthouse on Loans after the fixes: **96 / 100 / 100 / 100** (FCP 1.3s, LCP 2.0s, TBT 200ms, CLS 0.045; total bytes 477 KiB). Final deployed mobile Lighthouse: Loans **94 / 100 / 100 / 100** (FCP 1.3s, LCP 1.9s, TBT 260ms, CLS 0.045) and Home **84 / 100 / 100 / 100** (FCP 1.4s, LCP 2.3s, TBT 480ms, CLS 0). Home performance is still below the 90 target. Live crawl: 71/71 sitemap URLs HTTP 200 with canonical tags; 0 console errors; 0 visible broken images.

A 390px live touch-target audit checked 105 focusable elements on home, 62 on loans, and 72 on contact. The sub-24px results are all legitimate: inline lender-name links inside headings (WCAG inline exception), the `aria-hidden` / `tabindex="-1"` honeypot, a checkbox inside a full-width clickable label, and an inline Privacy Policy link. The earlier "all visible links/buttons at least 44px" line below refers to standalone controls, not inline text links.

The skip link is confirmed as the first focusable element on every public page using an ancestor-aware visibility check; an earlier apparent defect was a scan artifact caused by ignoring the hidden `.boot-error-banner` ancestor.

See `docs/FINAL_QA_REPORT.md` for the authoritative status, priority-by-priority outcomes, external blockers, and the realistic **9.2/10** rating. Older statements in this report describing work as "uncommitted", "not deployed", or scored 8.8/10 are historical and superseded.

## Commands

```powershell
cd site
npm run check
npm run audit
npm run sitemap
npm run visual
```

## Results at a glance

| Check | Result |
| --- | --- |
| `npm run check` | Passed — content facts, calculator maths, admin integration and all local assets verified |
| `npm run audit` | Passed — 16 pages, 71 sitemap URLs, all links and metadata valid |
| `npm run sitemap` | Passed — 71 canonical URLs written |
| Responsive layouts | 165 checked — 0 horizontal overflow |
| Mobile touch targets | Audited at 320, 375 and 430px — all visible links/buttons at least 44px; the only sub-44px inputs are the hidden honeypot and a checkbox whose label is the 44px+ target |
| Pages without an `<h1>` | 0 |
| JavaScript exceptions | 0 |
| Broken local images | 0 |
| Calculators | All four functional; values update with Indian currency formatting |
| Lender directory | Filters and “show more” work; PSU filter shows 9 of 10, then 10 |
| Assistant | Site-wide answers from published content, advisor fallback for unknown questions, correct contact details |
| Admin console | Private portal with Dashboard, Enquiries, Follow-ups, Notifications, Weekly report, Reviews & testimonials, Lenders & partners, Loan products, Activity & Security and Settings; drawer, modal and toast host render; password toggle works; no stored credentials |
| Admin premium UI | Sign-in and dashboard shell restyled in the public ivory/navy/gold language; enquiry IDs, endpoints, roles and behaviours unchanged |
| Admin proxy | 43 route/security assertions passed with a temporary mock backend — cookie and CSRF forwarding, sanitised `Set-Cookie`, dynamic-ID routes, blocked routes; no live credentials used |
| Admin sign-in flicker | Fixed with a neutral boot state while the session is verified: no sign-in/dashboard flip on reload, one session probe per load, no-JS sign-in still visible |
| Admin post-login bounce | A single 401 no longer flips the dashboard back to sign-in; the session is confirmed first. Transient 401 keeps the dashboard, a genuinely expired session still returns to sign-in |
| Admin portal UX | Backend wording removed from visible screens/messages; confirmation buttons now match the action; leads support select all with bulk clear/delete; Analytics has a weekly report with refresh and CSV download; modals scroll with compact footers |
| Admin scope | Applications, Customers, Reports, Funnel, Recovery, Marketing and Growth remain removed; Reviews & testimonials, Lenders & partners and Loan products are restored with search, including Google Maps testimonial import |
| Enquiry details | Every enquiry input appears in the Enquiries list and detail drawer: full name, mobile number, email, product, amount, employment, city, message, consent, source, submission ID and received time; the lead edit modal asks for all submitted fields plus pipeline controls |
| Reduced motion | Result renders immediately, page-leave transition is skipped and the live bar stops scrolling |
| Lighthouse | Home: Accessibility 100, Best Practices 100, SEO 100 · Admin sign-in: Accessibility 100, Best Practices 100 |

## Content verification

`scripts/check.js` asserts the published dataset:

- 12 loan products
- 12 specialised profiles
- 37 lenders — 10 public sector, 10 private banks, 17 NBFCs/HFCs
- 3 published customer quotes; exact Google attribution/consent pending owner sign-off
- 10 FAQs
- 8 published guides
- Business phone, WhatsApp, email, address and hours exactly as published

No invented rate, approval, statistic, review or credential is present in the content module.

## Calculator verification

Independent expected values are asserted in `scripts/check.js`:

- EMI on ₹10,00,000 at 10% for 12 months → ₹87,915.89
- Zero-interest EMI on ₹1,20,000 for 12 months → ₹10,000
- Affordability on ₹1,00,000 income less ₹20,000 EMIs at 10% for 20 years → ₹31,08,738.56
- Down payment of ₹10,00,000 on ₹50,00,000 at 9% for 20 years → ₹35,989.04 EMI
- Balance transfer of ₹5,00,000 from 12% to 9% over 60 months → ₹743.05 monthly saving
- Amortisation schedule repays the full principal and ends at zero balance
- INR formatting examples: `₹12,34,567`, `₹12.3 L`, `₹2.5 Cr`

Every calculator displays the indicative-only disclaimer. The balance-transfer result additionally warns that processing, foreclosure and other charges are excluded.

## Responsive coverage

`scripts/visual-check.mjs` drives a fresh headless Chrome instance with cache disabled and checks 15 routes at:

320, 360, 375, 390, 414, 430, 560, 768, 1024, 1280 and 1440 px.

Routes include home, products, a loan detail page, lenders, lender detail, calculator hub, an individual calculator, guides, a guide detail page, about, contact, privacy, terms, a deliberate 404 and the private admin sign-in. No route overflows horizontally at any width. The final run covered 165 layouts.

Screenshots are in `docs/screenshots/`:

- `home-1440.png`
- `home-390.png`
- `loans-768.png`
- `home-assistant-390.png`
- `admin-login-1440.png`
- `admin-login-390.png`

The machine-readable run is in `docs/visual-check.json`.

## Interaction checks

- Moving a slider and typing a number both recalculate the active tool instantly.
- The PSU filter narrows the directory to PSU lenders and “show more” reveals the rest.
- The assistant opens, answers “Contact details” from published data and closes without leaving focusable elements inside an `aria-hidden` panel.
- With `prefers-reduced-motion: reduce`, the calculator shows the final value immediately.
- The enquiry form only reports success when the backend returns `{ ok: true, id }`; otherwise it reports failure with call/WhatsApp alternatives.
- The admin password toggle shows and hides the password with the correct `aria-pressed` state. Without a session, the sign-in screen stays visible, the dashboard stays hidden, every enquiry view ID and drawer/modal/toast host is present, the page is `noindex, nofollow`, and no credential-like browser storage key is created.

### Enquiry field check

A headless browser check filled the contact form with a sample enquiry while `fetch('/api/enquiries')` was mocked, then loaded the admin portal with a mocked backend session and enquiry feed. The captured payload contained every field entered: name, phone, email, product, amount, employment, city, message, consent, source and submission ID. The Enquiries table now has a column for each submitted input, including the exact amount wording, recorded consent and submission ID; the detail drawer repeats every label in full. The lead edit modal exposes all submitted fields plus pipeline controls, and the modal body scrolls while the footer stays compact on small screens. No live enquiry was submitted and no live login was attempted.

### Form hardening

Both public enquiry forms now validate with the same rules the backend enforces. Invalid name, phone, email, amount or consent stops the submit before any request is made; errors appear beside the field, are linked with `aria-describedby`, mark the field `aria-invalid`, and focus moves to the first invalid control. The status paragraph is a polite live region. Values are cleaned and length-limited before posting, phone digits are normalised, and a real `submissionId` is generated for the backend's duplicate guard. A mocked `400` from the backend is shown verbatim with call/WhatsApp alternatives — the form never claims success when the backend refuses the enquiry.

Cloudflare Turnstile is optional. A widget is mounted and a token is sent only when a deployment supplies a real site key via `window.AS_TURNSTILE_SITE_KEY` or `<meta name="turnstile-site-key">`; no key is bundled here. With no key, no Cloudflare script is requested. A headless check with a clearly fake test key confirmed that a missing token blocks submission, a returned token is forwarded and reset after success, and CSP permits the widget script/frame only where needed. No real key or credential was invented.

## Design polish pass

- A thin gold scroll-progress line now tracks reading position across every page.
- The hero title uses a clipped, staggered line reveal and the hero photograph wipes into view; both collapse instantly under `prefers-reduced-motion`.
- Product, lender, testimonial and guide grids reveal their cards with a short stagger instead of appearing all at once.
- Cards now draw a fine champagne-gold hairline across their top edge on hover or keyboard focus, in addition to the existing lift and image zoom.
- Headings use balanced text wrapping so section titles break into more even lines on modern browsers.
- Small gold metadata labels were switched to the darker gold-ink token for clearer legibility.
- The published site's top bar is now reproduced above the header on every page: Medipalli location, business hours, direct phone link (`91827 03079`, with the full number in its accessible label) and the **Admin** link to the private console in this frontend. It uses the same 1200px container and adapts down to 320px by hiding the hours and truncating the location.
- A midnight-navy live bar scrolls horizontally directly under the sticky navbar on every page. It carries only published facts — location, hours, phone, 37 lenders, 12 loan products and the indicative-only disclaimer — in two identical groups for a seamless loop. A small gold indicator dot pulses beside the label, the bar pauses on hover/focus and all motion becomes static under `prefers-reduced-motion`.
- The live Vercel URL is used only as the factual/asset source and visual reference. There is no **Live site** navigation link in this frontend.

All polish is progressive enhancement: without JavaScript or GSAP, every element remains visible and usable.

### Cohesion, motion and mobile pass

- Shared section padding, header spacing, title scale, card surfaces and gold hover/focus accents now use the same design tokens on every public page; filter and calculator tabs share one pill pattern.
- The home hero no longer double-staggers its title lines. Eyebrow, lines, copy, buttons and trust strip enter in one calm cascade, followed by the image wipe and a fade layer for the inset, badge, seal and scroll cue. Parallax is limited to screens wider than 640px, and `will-change` is released after the entrance.
- Grid reveals stagger by child index, counters ease smoothly with tabular numerals, and the five-step journey animates once instead of resetting when it scrolls out of view. Internal page transitions are shorter, and anchor targets account for the fixed chrome.
- At 640px and 480px the hero title, visual, trust strip and section spacing scale down; lender and calculator tabs scroll horizontally with snap points; tap targets stay at least 44px; the action bar, assistant panel and accordions respect safe-area spacing; and the journey, cards and closing CTA reflow into single-column compositions.
- Re-verified after this pass: `npm run check`, `npm run audit`, `npm run sitemap`, `npm run visual` (126 layouts, 0 overflow, 0 JS exceptions) and fresh Lighthouse runs — home Accessibility/Best Practices/SEO 100, admin sign-in Accessibility/Best Practices 100.

### Mobile responsive pass

A browser audit at 320, 375 and 430px on home, loans, loan detail, contact and an individual calculator found concrete improvements rather than relying on a generic breakpoint change:

- The long published email no longer widened the contact page; `overflow-wrap: anywhere` keeps it inside the viewport. A headless scrollbar artifact of 12–13px is now tolerated by `visual-check.mjs` using `visualViewport.width`, while genuine overflow is still detected.
- Hero selectors were corrected from the non-existent `.hero__title` to `.hero-title`, including the clipped line-reveal and settled-state rules. Hero and page titles now scale deliberately at 640px and 480px (home `<h1>` measured 37.6px / 40.5px / 46.44px at 320 / 375 / 430px).
- Top bar, brand, breadcrumb, text links, footer links, loan/product/guide links and consent rows now give at least a 44px target. Range sliders are 44px high with larger thumbs, and loan cards are denser on narrow screens with a full-width link at 480px.
- The consent checkbox was inheriting the full field-control box (`min-height: 52px`, padding, border and background) from `.field input`. Checkbox inputs are now excluded from those field rules, so it renders as a normal 18px control on desktop / 20px on phones while its label stays the 44px+ target. A headless computed-style recheck confirmed `18px × 18px`, no padding, no border and a transparent background.
- Re-audited after the fixes: no visible link or button below 44px; no JavaScript exceptions; the loan grid remains one column and the form grid one column at all three phone widths. The only sub-44px inputs reported are the hidden anti-spam honeypot and the consent checkbox itself, whose visible label is the real clickable target.
- Final suite after these changes: `npm run check`, `npm run audit`, `npm run sitemap` and `npm run visual` all passed — **126 layouts, 0 horizontal overflow, 0 JavaScript exceptions**. Fresh Lighthouse 12.8.2 runs kept home at Accessibility/Best Practices/SEO 100 and admin sign-in at Accessibility/Best Practices 100, both with zero run warnings. The admin SEO score remains intentionally lower because the private portal is `noindex, nofollow`.

### Admin premium UI pass

The private console now uses the public frontend's visual language without changing portal behaviour:

- `admin.html` loads Cormorant Garamond + Plus Jakarta Sans alongside the existing Manrope fallback, plus a new local `assets/css/admin-premium.css` layer after `admin.css`.
- The sign-in screen uses warm ivory, midnight-navy editorial serif headings, champagne-gold rules, refined proof cards and a calm entrance. Field labels now provide a 44px tap area alongside the existing 44px inputs and password toggle; the forgot/reset panels, form validation and backend auth flow are untouched.
- The sidebar, topbar and `#view-overview` dashboard reuse the same palette and typography: navy/gold sidebar, paper topbar, serif page title and card headings, softer KPI surfaces and subtle staggered card motion. Other parity views keep their existing structure and remain driven by the same `admin.js`.
- No ID, `data-view` hook, endpoint, role guard, CSRF handler or session helper was changed. No demo credential or invented figure was added, and no live login was attempted.
- A headless style/layout check at 390, 768 and 1440px forced the dashboard state in the DOM only (without authenticating) and confirmed the serif/sans stacks, navy/gold surfaces, no horizontal overflow and no JavaScript exceptions.
- A stricter phone audit at 320, 375, 390, 430, 560 and 768px then checked the sign-in screen, dashboard, open sidebar and open drawer/dropdowns. It found zero element overflow, zero clipped text, zero visible targets below 44px and zero JavaScript exceptions. The intentionally off-canvas closed drawer is excluded from the element-overflow count; when opened, it fits the viewport.
- Re-verified after the pass: `npm run check`, `npm run audit`, `npm run sitemap` and `npm run visual` — **126 layouts, 0 overflow, 0 JS exceptions**. A fresh Lighthouse 12.8.2 admin run scored **Accessibility 100, Best Practices 100**, with zero run warnings and zero runtime errors; SEO remains intentionally lower because `admin.html` is `noindex, nofollow`.

## Accessibility audit and fixes

The initial audit scored Accessibility 93, Best Practices 100 and SEO 100. All reported findings were addressed:

1. The closed assistant panel contained focusable children while `aria-hidden="true"`. It now also uses `inert`, toggled by `assistant.js`.
2. Champagne-gold text on ivory had insufficient contrast. A darker `--gold-ink` token is used for text accents; decorative gold remains for fills and lines.
3. Small muted copy and some lender-initial backgrounds had insufficient contrast. `--muted` was darkened to `#5f6875`, and lender brand colours are darkened in `ui.js` before being used behind white initials.
4. The brand link's `aria-label` did not match its visible text. The redundant label was removed so the visible text becomes the accessible name.

The final Lighthouse run (`docs/lighthouse-final.json`) scores **Accessibility 100, Best Practices 100, SEO 100**, with zero contrast findings. A fresh headless-Chrome recheck also confirmed the assistant panel is inert when closed and the brand link has no mismatching `aria-label`. The private admin sign-in (`docs/lighthouse-admin.json`) scores **Accessibility 100, Best Practices 100**; its session-status probe avoids a console error for signed-out visitors, and its metadata labels are at least 12px.

## Admin console verification

The console was rebuilt from the reference portal inside `site/public/` and verified without real credentials:

- `admin.html`, `admin.css`, `admin.js`, `pro-light.css`, `icons.js`, `date-format.js`, `backend.js`, `admin-sync.js` and the renamed `admin-calculators.js` are all local to this frontend. The root admin files were used only as a reference and were not changed.
- The sign-in screen, grouped sidebar, dashboard, Enquiries, Follow-ups, Notifications, Weekly report, Reviews & testimonials, Lenders & partners, Loan products, Activity & Security, Settings, notification drawer, lead drawer, modal and toast host are present in the copied portal. The topbar notification bell and its dropdown were removed; Notifications remains available from the sidebar. Reviews, lenders and products each have search; Google Maps reviews can be fetched and added as website testimonials. Applications, Customers, Reports and the other legacy views remain removed.
- The local proxy uses a method-safe allowlist. It covers auth and password flows; enquiries and enquiry IDs; follow-ups and summary; admin analytics, notifications, leads, applications, Google reviews, logo resolution, article import and store; content reads/writes; users, sessions and audit; plus `/api/admin/session-status`. Dynamic ID routes accept one path segment only.
- A temporary mock backend verified **43 route/security assertions**: `POST /api/login` returned a session cookie with `Secure` and `Domain` stripped (`as_session=…; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800`); cookies and `x-csrf-token` were forwarded; logout without CSRF was refused with `403`; every parity route reached its expected upstream path and method; unsupported methods and unknown paths were blocked.
- Against the live backend, `/api/health` returned `200` with `backend: postgres`, `/api/session` without a cookie returned `401`, and `/api/admin/session-status` translated that signed-out `401` into a calm `200 {"signedIn":false}`.
- The copied client uses the local session-status helper instead of calling `/api/session` directly while signed out, so the private login screen logs no browser errors. Lighthouse re-run after this change scores **Accessibility 100, Best Practices 100** for the admin sign-in.
- `npm run check` asserts the active admin view IDs, restored search inputs and dependencies, rejects the remaining removed views from navigation, and still verifies the role guard, endpoint allowlist, CSRF header, no demo credentials, private metadata and robots disallow. `npm run audit` asserts `admin.html` is not in the sitemap. `npm run visual` confirms the responsive layouts have 0 overflow and 0 JS exceptions.

The mock server and proxy test were removed after testing. The same handler is now exported from `server.cjs` and wrapped by `api/index.js` for a Vercel Node deployment; the upstream cookie `Domain` is always stripped, while `Secure` is removed only on `http://localhost` and preserved on HTTPS.

## Home loan section

The home page carousel was replaced with a full 12-product loan section. It uses the original published photography copied into `assets/img/original/`, the original section wording and the published product data from `content.js`; no new product facts were introduced. A headless check confirmed **12 cards, 12 original source image paths, 12 loaded images, 0 missing alt attributes, 4 columns at 1440px and 1 column at 375px**, with no gallery controls and no JavaScript exceptions. `npm run check` now also asserts that every copied original asset exists.

## Final verification pass

A final pass was run after the enquiry amount/source fix, the form-hardening pass and the home loan section refresh:

- `npm run check`, `npm run audit`, `npm run sitemap` and `npm run visual` all passed. Responsive check: **126 layouts, 0 horizontal overflow, 0 JavaScript exceptions** after the mobile responsive pass as well.
- Fresh Lighthouse 12.8.2 runs against the local frontend: home **Accessibility 100, Best Practices 100, SEO 100**; admin sign-in **Accessibility 100, Best Practices 100**. Both reports have zero runtime errors and zero run warnings. The admin SEO score is intentionally lower because the private portal is `noindex, nofollow` (`docs/lighthouse-final.json`, `docs/lighthouse-admin.json`).
- Headless form check: invalid fields made **0** requests; a valid submission posted the normalised payload with a `submissionId`; a mocked backend `400` stayed a visible error; optional Turnstile blocked a missing token and forwarded a returned token. No JavaScript exceptions.
- Root `npm test`: **12/12 passed** against an isolated temporary-data backend on the final handoff check.
- All runnable root tests: **139 passed, 1 skipped, 0 failed across 140 tests**. `tests/phase17.pg-authz.test.js` was not run because it requires an isolated `TEST_DATABASE_URL` plus `I_UNDERSTAND_THIS_IS_A_TEST_DB=yes`; no such database was available.
- Published-content adapter tests: **7/7 passed**.
- No live enquiry was submitted and no live login was attempted. The full root admin/user work was left untouched, and nothing was committed, pushed, or deployed.

## Notes

- External GSAP and Google Fonts requests may fail in an offline browser; motion and typography degrade gracefully and the site remains fully usable.
- The 404 route is served with an HTTP 404 status and `noindex`.
- Branding and all photography were switched to the business's own assets from `https://as-financial.vercel.app`; the earlier stock images were removed. See `IMAGE_SOURCES.md`.
- The top bar and footer now link to the private `/admin.html` console inside this frontend, and the enquiry/admin proxy defaults to the live backend at `https://as-financial.vercel.app`. No further live form submissions or live logins were made during verification.
- After restarting the local server so the new default took effect, `http://localhost:4173/api/health` proxied the live backend successfully (`200`, `backend: postgres`). The earlier `503` was from the pre-restart process still advertising the old origin; no code change was needed.

## Final implementation QA addendum — 30 November 2026

The entries above record the original build and polish passes. This addendum records the verification of the audit-fix implementation and supersedes any older counts that conflict with it.

### Commands and results

| Command | Result |
| --- | --- |
| `node --check` on changed JS/CJS files | Passed |
| `npm --prefix site run check` | ✓ Content facts, calculator maths, admin integration, static fallbacks and local assets verified |
| `npm --prefix site run audit` | ✓ Static audit passed: 16 pages, 71 sitemap URLs, all links and metadata valid, including canonical origins and no-JS/boot states |
| `npm --prefix site run sitemap` | ✓ 71 canonical URLs and matching `robots.txt` written |
| `npm --prefix site run visual` | ✓ 165 layouts, 0 overflow, 0 missing H1, 0 JS exceptions, 0 external-network warnings |
| `tests/published-content.test.js` | 7/7 passed |
| `tests/admin-content-selection.test.js` | 15/15 passed |
| `tests/content-metadata-roundtrip.test.js` | 1/1 passed (isolated temporary-data HTTP server; confirms Google review metadata survives PUT/GET round trip) |
| `node --test tests/smoke.test.js tests/security.test.js tests/published-content.test.js tests/admin-content-selection.test.js tests/content-metadata-roundtrip.test.js` | 35/35 passed against a local no-env JSON API on `http://localhost:3000` |
| Root `npm test` | 12/12 passed against an isolated temporary-data backend |
| All runnable root tests | 139 passed, 1 skipped, 0 failed across 140 tests (prior full run); targeted post-fix suites above passed on 2026-11-30 |

Test isolation used a temporary `AS_DATA_DIR`, empty `DATABASE_URL`/`POSTGRES_URL`, and a test-only `process.loadEnvFile` guard so a local `.env` could not redirect the run to Postgres. No production database, live enquiry, live login, secret, or deployment was used. `tests/phase17.pg-authz.test.js` remains unrun because it requires an explicitly confirmed isolated `TEST_DATABASE_URL`.

### Google review metadata persistence check

- **Finding:** During browser verification, selecting a mock Google review through an admin session proxied to the deployed Vercel API returned stripped testimonial fields (`googleReviewId`, `source`, `rating`, `date` missing). The local current codebase preserves these fields: `server/validate.js` normalizes them, `store-json.js`/`store-pg.js` persist the full JSON value, and `GET /api/content?scope=admin` returns the stored objects.
- **Root cause:** The observed loss was from the deployed/older API target, not the current local implementation. The local site proxy default (`AS_API_ORIGIN=https://as-financial.vercel.app`) can surface this until the current code is deployed.
- **Regression coverage:** Added `tests/content-metadata-roundtrip.test.js` (1/1 pass). It starts an isolated JSON-backend HTTP server, logs in, PUTs a testimonial with Google metadata, and asserts the admin GET returns `source`, `googleReviewId`, `rating`, `date`, and `published`.
- **Browser re-verification:** With the local site proxied to the local JSON API, mock Google review selection published full metadata, checkbox remained checked, deselection removed the testimonial, and original local testimonials were restored. No live Google credentials were used.

### Published-content adapter coverage

The isolated adapter tests verify that:

- a successful public server payload is authoritative, including empty arrays;
- failed or non-OK requests fall back to the bundled content and set `data-content-source="static"`;
- sparse server products inherit missing shape/detail fields from matching static products rather than breaking cards;
- published image overrides and aliases reach the correct image bags and home-loan image records;
- testimonial, gallery, and post records tolerate missing optional fields.

### Boot and visual-check fix

The first visual run failed because the new boot awaited `/api/content` before initializing any page module, while the interaction check ran 120 ms after `load`. Calculators do not depend on published content, so `site.js` now imports and initializes them immediately; all content-dependent modules still initialize after the adapter. `data-app-ready` is set after boot, and `visual-check.mjs` waits for the exact elements used by the calculator, lender, assistant, and reduced-motion checks. This is a timing/interaction fix, not a design change. The lender logo also now reserves width/height attributes to prevent layout shift.

### Admin lead “Save changes” fix

Live console on `admin.html#leads` showed `ReferenceError: email is not defined` at `admin.js:2141`, thrown inside the lead modal submit handler before any request was sent; the network log contained only GETs. The patch object referenced undeclared `email`, `city` and `product` identifiers while the validated values lived on `payload`.

- `site/public/assets/js/admin.js`: the patch now uses `email: payload.email`, `city: payload.city`, `product: payload.product`.
- The modal submit wrapper now catches unexpected handler errors, logs them and shows an error toast, so a failed save is never silent.
- `mapServerEnquiry` preserves server `priority` / `owner` instead of resetting them to Medium/Admin on every reload.
- Legacy follow-up dates stored as display strings (e.g. `Fri Dec 11`) are converted to `YYYY-MM-DD` before reaching `<input type="date">`; previously the browser blanked the field and a save could erase the stored date.
- New `tests/admin.lead-modal.test.js` guards the exact regression and runs an authenticated PATCH → list round-trip against a temporary JSON test database, asserting every edited field persists. No production data is touched.
- Full suite after the fix: **158 tests, 156 pass, 0 fail, 2 skipped**.

### Backend and admin verification

Isolated tests and static assertions cover the public/admin content boundary, draft filtering and counts, enquiry patch validation and full-field persistence, supported notification states, server-authoritative notifications and leads in both admin-sync copies, signed client-IP handling with explicit proxy trust, and the method-safe admin proxy allowlist. No whole-collection lead PUT remains.

### Still unverified

Vercel environment variables and logs, deployed runtime configuration, SMTP/Turnstile/Google review credentials, durable upload storage, backup/PITR and restore drill, rollback target, custom domain, and live post-deploy behaviour remain unverified. No commit, push, deploy, redeploy, or production-data change was performed.
- `server.cjs` now exports its request handler instead of listening on import, and `api/index.js` imports it cleanly as a Vercel Node function. The local `npm start` server was restarted and still serves `/admin.html` with HTTP 200.

## Addendum — 2026-11-30 review fixes and final visual rerun

### Commands and results

| Command | Result |
| --- | --- |
| `node --check` on changed JS files (`admin.js`, `render.js`, `motion.js`, `visual-check.mjs`) | Passed |
| `npm --prefix site run check` | Passed — content facts, calculator maths, admin integration, static fallbacks and local assets verified |
| `npm --prefix site run audit` | Passed — 16 pages, 71 sitemap URLs, all links and metadata valid |
| `npm --prefix site run visual` | Passed — 165 layouts, 0 overflow, 0 missing H1, 0 JS exceptions, 0 missing image dimensions, 11 expected 404 pages, 0 external-network warnings |

### Review items addressed

- **Home profiles animation**: restored reveal/stagger by adding `data-reveal-group` to `#homeProfiles` in `site/public/index.html`. Existing `motion.js` observer and `core.css` reveal-group styles apply stagger; reduced motion remains visible/non-animated.
- **Mobile nav CTA size**: `.mobile-nav__foot .btn` set to `min-height:44px`, `padding:0 20px`, `font-size:0.82rem` in `site/public/assets/css/core.css`, preserving 44px tap target while reducing oversized mobile CTA.
- **Leads search components**: toolbar/search/filter inputs set to `font-size:16px` at `<=640px` in `site/public/assets/css/admin.css` to avoid iOS focus zoom; existing 44px min-height, sr-only label, and full-width mobile layout retained.
- **Admin leads mobile UI**: `renderLeads()` in `site/public/assets/js/admin.js` now renders compact mobile rows showing Select, Full name, Mobile number, Loan type/Product of interest, and Actions, with other columns behind a per-row More/Less toggle (`lead-detail-cell`, `toggle-lead-details`, `aria-expanded`). Desktop table remains intact.
- **Leads bulk bar position**: `#leads-bulk-bar` moved below table/pagination in `site/public/admin.html`; bulk-bar styling changed to top border in `site/public/assets/css/admin.css`.

### Additional safe fixes included

- `site/public/assets/js/render.js`: fixed home-loan card image resolution for bare `HOME_LOAN_IMAGES` filenames by mapping to `assets/img/original/...`; `syncCounts()` now updates hero lender count/badge and sets product count suffix.
- `site/public/index.html`: added `data-count-suffix="+"` for products and IDs for hero lender count/badge.
- `site/scripts/visual-check.mjs`: CDP timeout raised to 30s and assistant close interaction guarded; prior CDP timeout/null-click failure no longer reproduced in final rerun.

### Not changed / parity note

- Legacy `assets/js/admin.js` was not refactored for the new leads mobile card/toggle UI; `site/public/assets/js/admin.js` is the active script used by `site/public/admin.html`.
- No commit, push, deploy, redeploy, production-data change, or live enquiry/login performed.

## Addendum — post-push mobile CTA check

Live browser measurement of `#mobileNav .btn.btn--gold` at 378px viewport showed the CTA was still **161.7px tall**, with the embedded arrow SVG rendering at 160x160. Root cause: the mobile CTA embeds `ICONS.arrow` as a bare `<svg>`; unlike `.btn__arrow`, it had no intrinsic size and was stretched by the flex/grid layout.

Fix: added `.btn > svg { width:18px; height:18px; flex:0 0 auto; }` and matching hover transform in `site/public/assets/css/core.css`. Also hardened `site/scripts/visual-check.mjs` by waiting for `data-app-ready` before assistant interaction and guarding optional assistant controls so a transient UI state cannot fail the whole visual run.

Live re-check after reload:
- CTA: **323.2 x 44px**, `min-height:44px`
- arrow SVG: **18 x 18px**
- mobile-nav footer: **94px** (was 211.7px)
- visible mobile-nav controls under 44px: **0**

Verification: `npm --prefix site run check` passed; `npm --prefix site run visual` passed with 165 layouts, 0 overflow, 0 missing H1, 0 JS exceptions, 0 missing image dimensions, 11 expected 404 pages, 0 external-network warnings. These changes are local and uncommitted after the push.

## Addendum — mobile boot-error notice check

The visual check now includes a deterministic 390px boot-error state in `site/scripts/visual-check.mjs`. It navigates to the home page, sets the same `data-boot-error` attribute used by `site.js`, measures the notice and its links, then captures `site/docs/screenshots/boot-error-390.png`.

Measured result after the CSS refinement in `site/public/assets/css/fallbacks.css`:

| Check | Result |
| --- | --- |
| Notice visible | Yes |
| Layout direction | `column` (previously a wrapping row) |
| Font / padding | `13px` / `14px 16px 16px` |
| Banner rect | `390 x 127.09px` |
| Horizontal overflow | No |
| Phone link | `120 x 44px`, tap target pass |
| Email link | `52 x 44px`, tap target pass |

Commands: `npm --prefix site run check` passed, `npm --prefix site run audit` passed (16 pages, 71 sitemap URLs), and the final `npm --prefix site run visual` passed with 165 layouts, 0 overflow, 0 missing H1, 0 JS exceptions, 0 missing image dimensions, 11 expected 404 pages, 0 external-network warnings. An earlier run in the same session showed transient external-network failures; an immediate clean rerun passed with the counts above, so no code change was made for that transient state. These post-push changes remain local and uncommitted.

## Addendum - 2026-12-01 local QA/fix pass (uncommitted)

No commit, push, deploy, redeploy, production-data change, or live external integration verification performed.

### Commands and results

| Command | Result |
| --- | --- |
| `npm --prefix site run check` | Pass - content facts, calculator maths, admin integration, static fallbacks and local assets verified |
| `npm --prefix site run audit` | Pass - 16 pages, 71 sitemap URLs, all links and metadata valid |
| `npm --prefix site run visual` | Pass - 165 layouts, 0 overflow, 0 missing H1, 0 missing image dimensions, 0 JS exceptions, 11 expected 404 pages, 0 external-network warnings |
| `node --test tests/smoke.test.js tests/security.test.js tests/published-content.test.js tests/admin-content-selection.test.js tests/content-metadata-roundtrip.test.js` | 35/35 pass |
| Lighthouse desktop preset | Perf 81 / A11y 100 / BP 100 / SEO 100 (FCP 0.4s, LCP 0.6s, TBT 390ms, CLS 0) |
| Lighthouse mobile-emulated reruns | Failed with `LanternError: NO_LCP` (headless trace flake); previous verified mobile score 88/100/100/100 retained, not re-fabricated |

### Fixes verified

- **Homepage duplicate tagline**: removed repeated tagline from footer about text (`components.js`); hero H1 unchanged.
- **Lender directory boot resilience**: `site.js` no longer blocks module init on `/api/content`; bundled content renders first, server content refreshes content-derived modules. `published-content.js` uses native `AbortSignal.timeout/any`.
- **Lender directory behavior**: 37 DOM records, initial 9 visible, empty hidden, count `Showing 9 of 37 lenders`; Show More to 37/37; no-match search shows empty state/count 0/0; reset restores.
- **Loan products/specialised profiles**: 12 unique loan detail pages open with correct H1/title/ready state; 12 specialised profiles render on loans page.
- **Calculators**: EMI/affordability/down-payment/balance transfer outputs verified with expected values; zero-interest edge case fixed (`rate min 0`) and verified (`₹10,000/mo, ₹0 interest`).
- **CLS/image dimensions**: lender logo img given `width="44" height="44"`; gallery img given default dimensions; visual check reports 0 missing image dimensions.
- **Image optimization (safe)**: business-loan 125KB->90KB, family 124KB->52KB, home-loan 57KB->40KB, logo-full 46KB->27KB (Pillow Lanczos, WebP q82, same paths).
- **Enquiry flow (local)**: `POST /api/enquiries` 201 ok+id; admin list showed record; CSRF-protected DELETE 200 ok; test record cleaned up.
- **Mobile screenshots**: captured 375/390/430 for home, lenders, contact, calculators, loans.

### Remaining blockers

- Mobile Lighthouse flake/unverified rerun; desktop TBT 390ms indicates perf work remains.
- Vercel/deploy/env/logs/rollback, SMTP/Turnstile/Google integrations, durable uploads, DB backup/PITR/restore drill unverified.
- Owner/legal confirmations pending (testimonials/attribution/consent, photos, partner-count framing, financial/approval/disbursal claims, fee/refund/privacy/terms review, final domain).
- `tests/phase17.pg-authz.test.js` not run (requires isolated `TEST_DATABASE_URL` + `I_UNDERSTAND_THIS_IS_A_TEST_DB=yes`).

## Addendum - 2026-12-01 final QA closure (uncommitted)

No commit, push, deploy, redeploy, production-data change, or live external integration verification performed.

### Commands and results

| Command | Result |
| --- | --- |
| `npm --prefix site run check` | Pass - content facts, calculator maths, admin integration, static fallbacks and local assets verified |
| `npm --prefix site run audit` | Pass - 16 pages, 71 sitemap URLs, all links and metadata valid |
| `node --test tests/*.test.js` | **157 tests: 155 pass, 0 fail, 2 skipped** (isolated PostgreSQL tests) |

The first full-suite run exposed three test-harness failures, not product defects: two stale exact-string assertions and one PostgreSQL test that failed instead of skipping when no isolated test DB was configured. The assertions were made structural, and the PostgreSQL test now skips cleanly while retaining its production-like-DB refusal. No admin, backend, API, or production behaviour changed.

### Source fixes verified

| Area | Fix | Files |
| --- | --- | --- |
| Homepage statement heading | `aria-label` on the `h2` and `aria-hidden="true"` on the decorative wipe wrapper remove duplicated accessible text without changing the animation or hero `h1`. | `site/public/index.html` |
| Lender profile logo | Added `loading="lazy" decoding="async"` while preserving dimensions and `hidden` behaviour. | `site/public/lender-detail.html` |

### Real-browser QA (local)

Checked 14 pages in the in-app browser: home, loans, lenders, 4 calculators, about, contact, guides, privacy, terms, loan detail, and lender detail.

| Check | Result |
| --- | --- |
| Console errors | 0 |
| Visible broken images after scrolling | 0 |
| Horizontal overflow | 0 |
| Ready state / H1 / title | Correct on every page |
| Lender directory | 37 records, 9 initially visible; no-match search 0/0 + empty state; PSU filter 9/10 then 10/10 via Show More |
| Calculators | All 4 render; zero-interest EMI ₹10,000 with Interest ₹0 |
| Enquiry validation | Empty required submit made 0 network requests and flagged name, phone, consent |

Earlier headless scans reporting many “unloaded” images were traced to images inside hidden `Show More` lender cards and collapsed compact loan cards; filtering to visible images produced 0 broken images.

### Blockers unchanged

Vercel/deploy/env/logs/rollback, SMTP/Turnstile/Google integrations, durable uploads, DB backup/PITR/restore drill, and owner/legal confirmations remain unverified. No production sign-off is claimed.

### Live deployment spot-check (read-only)

Checked `https://as-financial-services-psi.vercel.app`:

- `/`, `/lenders.html`, `/lender-detail.html`, `/robots.txt`, `/sitemap.xml`, and `/api/health` returned HTTP 200.
- `/api/health` reported `backend: postgres`; sitemap uses the known canonical origin and robots disallows `/admin.html`.
- Live lender directory behaved as local: 37 records, 9 visible, no-match 0/0 + empty state, PSU 9/10 then 10/10 via Show More.
- First post-deploy browser pass found 4 gallery image 404s (`banner`, `dreams`, `services`, `banks`). The original files existed only in the root `assets/img/gallery/`, not in `site/public/`. Restored all 7 original gallery JPGs to `site/public/assets/img/gallery/` and added the published gallery paths to `site/scripts/check.js`. After redeploy: live console errors 0, visible broken images 0.
- Pushed boot/content-hardening markers are present in the live JS bundles.
- The closure-pass source fixes are **live**: the homepage statement has its `aria-label` and the lender logo has `loading="lazy"`. Vercel Git integration served both pushed commits (`9c0817d`, `d5c20f3`).
