# AS Financial — new premium frontend

This folder is a **new, self-contained frontend** for AS Financial Services and Solutions. It was built from scratch in `site/` so the existing website, its uncommitted edits and its backend remain untouched.

## What is here

- `public/` — static site, original design system, all pages and local assets.
- `server.cjs` — small Node static server with clean URLs, an `/api/enquiries` proxy and a method-safe, full-parity same-origin allowlist for the private admin console, all pointing to the existing backend at `https://as-financial.vercel.app`.
- `scripts/generate-sitemap.js` — generates `public/sitemap.xml` from real routes.
- `scripts/check.js` — verifies content counts, calculator maths and local assets.
- `docs/` — setup, AI behaviour, image sources and the final testing report.

The visual language is original: warm ivory, white, midnight navy and champagne gold; Cormorant Garamond + Plus Jakarta Sans; GSAP/ScrollTrigger scroll scenes with a reduced-motion fallback.

Every route opens with the reference-style top bar (location, hours, phone and Admin), followed by the sticky navbar and a horizontally scrolling live bar containing only published business facts. The live bar pauses on hover/focus and stops completely under `prefers-reduced-motion`.

Shared visual rhythm: section spacing, header hierarchy, card surfaces, gold hover/focus accents and pill tabs now follow the same tokens across every page. The home entrance coordinates clipped title lines, the photograph wipe, floating details and the scroll cue in one smooth sequence; parallax runs only on wider screens, journey steps reveal once, and `will-change` is cleared when the entrance settles. Small screens get compact hero/copy scales, scrollable filter and calculator tabs, at least 44px tap targets, and safe-area spacing for the action bar and assistant. The mobile pass also wraps long email addresses inside the viewport, gives top-bar/footer/breadcrumb/card links real 44px targets, enlarges range controls, compacts loan cards at 480px and keeps the consent checkbox from inheriting full field-control styling.

## Run locally

```powershell
cd site
npm start
```

Open `http://localhost:4173`.

Enquiry forms proxy to the existing live backend by default. Override the origin if you are running a different backend locally:

```powershell
$env:AS_API_ORIGIN = "http://127.0.0.1:3000"
npm start
```

The top bar and footer **Admin** links now open the private console in this frontend at `/admin.html`. The old Vercel admin URL is not linked as a destination; the live site remains the factual, visual and backend reference only.

`server.cjs` never invents a success. If the backend is unreachable it returns a real `503`, and the form tells the visitor to call or WhatsApp instead. It does not store enquiries or hold API keys.

## Enquiry forms

Both public enquiry forms validate name, phone, email, amount and consent with the same rules the backend enforces. Errors appear beside the affected field, are linked with `aria-describedby`, and focus moves to the first invalid control. Values are cleaned and length-limited before posting, phone digits are normalised, and a real `submissionId` is generated for the backend duplicate guard. A backend error is always shown as an error; success appears only when the backend confirms `{ ok: true, id }`.

Cloudflare Turnstile is optional and no key is bundled. If the backend has Turnstile enforcement enabled, supply the matching **real** site key before the page scripts run, either as `window.AS_TURNSTILE_SITE_KEY` or as `<meta name="turnstile-site-key" content="…">` on the form pages. The form then mounts the widget, sends `turnstileToken` and stops a submission that has no token. Without a site key, no Cloudflare script is requested and existing behaviour is unchanged. The backend secret (`TURNSTILE_SECRET_KEY` or `AS_TURNSTILE_SECRET_KEY`) remains outside this repository.

## Admin console

`/admin.html` is a private, `noindex, nofollow` console built inside this frontend from the same portal design as the reference admin. It uses the existing secured backend — there is no demo login, demo credential or invented dashboard figure. Website Health was removed at request; the other reference views remain.

- **Auth:** `POST /api/login` sets an HttpOnly `as_session` cookie; the returned CSRF token is kept only in memory and sent on every mutation, including `POST /api/logout`.
- **Roles:** only `admin`, `super_admin` and `staff` sessions enter the dashboard. Other roles are signed out and refused.
- **Session restore:** the local `/api/admin/session-status` helper asks the backend for `/api/session` and calmly returns `{ signedIn: false }` for 401, so a signed-out visitor sees the login screen with no browser-console errors.
- **Data:** enquiries, follow-ups, applications, analytics, notifications, users, sessions, audit and content all read from the existing backend. If a backend call fails, the portal shows a real error instead of a fabricated figure.
- **Views:** Dashboard, Enquiries, Follow-ups, Applications, Analytics & Reports, Customers, Lenders & Products, Reviews & Content, Activity & Security and Settings, plus grouped navigation, the notification drawer, lead detail drawer, reusable modal and toast host.
- **Components:** the copied portal assets are local (`pro-light.css`, `admin.css`, `icons.js`, `date-format.js`, `backend.js`, `admin.js`, `admin-sync.js` and the renamed `admin-calculators.js`). They do not replace the premium public frontend assets.
- **Premium UI:** a local `assets/css/admin-premium.css` layer restyles the sign-in screen, sidebar, topbar and dashboard in the public ivory/navy/gold and serif/sans language. It is visual only: parity IDs, views, endpoints, roles and backend behaviour remain unchanged.
- **Privacy:** the console stores no password, session token or credential in browser storage. `robots.txt` disallows `/admin.html`, and the server also returns `X-Robots-Tag: noindex, nofollow`.

`server.cjs` forwards a method-safe allowlist on the same origin. It covers login/session/logout and password flows; enquiries and enquiry IDs; follow-ups and summary; admin analytics, notifications, leads, applications, Google reviews, logo resolution, article import and store; content reads/writes; users, sessions and audit; plus the local `/api/admin/session-status` helper. Dynamic ID routes match one path segment only, and unsupported methods/paths are refused. It strips the upstream `Domain` so cookies are scoped to the current host and strips `Secure` only on `http://localhost`; on HTTPS the flag is preserved. The same handler is exported for Vercel through `api/index.js` and `vercel.json`. A static-only deployment serves the public pages, but the admin console needs those same-origin routes.

## Verify

```powershell
npm run check
npm run audit
npm run sitemap
npm run visual
```

`npm run check` asserts:

- 12 products, 12 specialised profiles, 37 lenders (10 PSU / 10 private / 17 NBFC-HFC), 3 published testimonials, 10 FAQs, 8 guides.
- Calculator outputs against independently stated expected values, zero-rate handling, amortisation balance returning to zero, and Indian currency formatting.
- Every locally referenced JPG/PNG asset, `favicon.png`, `robots.txt` and `sitemap.xml` exists.
- The admin console has the reference portal’s remaining views, drawers, modal, toast host and local dependencies; it uses the real backend endpoint allowlist, role guard and CSRF header, contains no demo credentials, and is private and disallowed in `robots.txt`.

`npm run audit` additionally verifies every internal link and local source, required metadata on all 14 pages (with private-page rules for `admin.html`), sitemap targets and slugs, and the absence of development hosts in production files. `npm run visual` checks 126 responsive layouts and the admin sign-in interactions in headless Chrome. Its overflow check uses `visualViewport.width` with a small scrollbar tolerance. A separate 320/375/430px browser audit confirmed the hero/page-title scales, single-column grids and 44px visible tap targets; see `TESTING_REPORT.md`.

## Routes

Static pages: `/`, `/loans.html`, `/lenders.html`, `/calculators.html`, `/guides.html`, `/about.html`, `/contact.html`, `/privacy-policy.html`, `/terms-of-use.html`, `/404.html`.

Parameterised pages:

- `/calculator.html?tool=emi|affordability|down-payment|balance-transfer`
- `/loan-detail.html?product=<slug>`
- `/guide.html?guide=<slug>`

These update their title, description, canonical URL and structured data at runtime.

## Calculators

All maths is pure and lives in `public/assets/js/finance.js`. The UI in `calculators.js` only collects inputs and formats the output. Every result is labelled indicative; it is never presented as an offer, quote or approval. Rates shown in the lender directory are indicative published figures, not new claims.

## Assistant

`Ask AI` is a **site guide** built from published content across `content.js` — products, lenders, guides, calculators, FAQs, policies and contact details. It has no model call, no API key and no conversation storage. Unknown questions are routed to an advisor instead of being guessed. See [AI_FALLBACK.md](AI_FALLBACK.md).

## Deployment

The public pages are static and can be deployed from `site/public/` to any static host. Because detail routes use query strings, no special rewrite rules are needed there. For the private admin console, deploy the `site/` directory to Vercel as a Node project: `api/index.js` wraps the exported `server.cjs` handler and `vercel.json` rewrites all routes to it, so the same-origin API allowlist works in production. `AS_API_ORIGIN` defaults to the existing secured backend and only needs overriding if that origin changes. Keep the canonical domain in sync in:

- every page's `<link rel="canonical">` and Open Graph tags,
- `scripts/generate-sitemap.js`,
- `public/robots.txt`,
- `public/assets/js/pages.js`.

Run `npm run sitemap` before deploying. If a deployment pipeline supplies a real publication date, set `SITE_LASTMOD` when generating the sitemap; otherwise no invented `lastmod` date is written.

## Facts and safety

- Business data, product descriptions, lender names, testimonials, FAQs, guides, legal copy and all photography/logo assets come from the live site at `https://as-financial.vercel.app`. See [IMAGE_SOURCES.md](IMAGE_SOURCES.md). That URL is a source/reference only; it is not exposed as a "Live site" navigation link.
- No invented rates, approvals, statistics, reviews or credentials were added. The admin console shows `—` and a real error if the backend does not supply a figure.
- Guide pages show only the published summaries; the source site did not publish full article bodies, so the pages say so rather than fabricating text.
- The floating action bar offers Call advisor, WhatsApp, Apply now and Ask AI on every page.
