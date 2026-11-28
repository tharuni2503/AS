# Final QA report — AS Financial Services frontend

**Date:** 2026-11-28  
**Status:** Final QA work is complete and verified locally. The new loan-detail card UI is **committed locally but not deployed**; production still serves the previously deployed release until explicit deployment authorization is given.

## Scope

Focused polish of the existing premium frontend only. No redesign: the ivory/navy/gold palette, Cormorant Garamond + Plus Jakarta Sans typography, section order, cards, buttons, forms, calculators, and editorial identity are preserved.

## Verification commands

All commands were run from `site/`:

| Command | Result |
| --- | --- |
| `npm run check` | ✓ Content facts, calculator maths, admin integration, static fallbacks and local assets verified |
| `npm run audit` | ✓ Static audit passed: 14 pages, 33 sitemap URLs, all links and metadata valid |
| `npm run visual` | ✓ 154 layouts, 0 overflow, 0 JS exceptions |

Visual summary from `docs/visual-check.json`:

- `missingImageDimensions: 0`
- `pagesWithoutH1: 0`
- `externalNetworkWarnings: 0`
- Reduced motion: `motionReady:false`, `journeyActive:true`, `stepsActive:true`, `statementWordsVisible:true`, `progressPositioned:true`
- Reduced-motion calculator result still matches the expected value.

## Lighthouse results (local, final run)

Command pattern:

```text
npx --yes lighthouse <url> --only-categories=performance,accessibility,best-practices,seo --chrome-flags="--headless=new --disable-gpu --no-sandbox"
```

Scores are Performance / Accessibility / Best Practices / SEO.

| Page | Scores | FCP | LCP | TBT | CLS |
| --- | --- | ---: | ---: | ---: | ---: |
| Home | 96 / 100 / 100 / 100 | 1.5 s | 2.4 s | 120 ms | 0 |
| Loans | 98 / 100 / 100 / 100 | 1.6 s | 2.1 s | 40 ms | 0.01 |
| About | 99 / 100 / 100 / 100 | 1.3 s | 2.1 s | 10 ms | 0 |
| Contact | 97 / 100 / 100 / 100 | 1.5 s | 2.5 s | 40 ms | 0 |
| Calculators index | 99 / 100 / 100 / 100 | 1.5 s | 2.1 s | 30 ms | 0 |
| Calculator | 99 / 100 / 100 / 100 | 1.2 s | 2.1 s | 60 ms | 0 |
| Loan detail | 98 / 100 / 100 / 100 | 1.4 s | 2.3 s | 30 ms | 0 |
| Lenders | 99 / 100 / 100 / 100 | 1.5 s | 2.1 s | 30 ms | 0 |
| Guides | 99 / 100 / 100 / 100 | 1.3 s | 2.1 s | 20 ms | 0.012 |
| Guide | 98 / 100 / 100 / 100 | 1.6 s | 2.3 s | 50 ms | 0 |
| Privacy policy | 98 / 100 / 100 / 100 | 1.3 s | 2.4 s | 10 ms | 0 |
| Terms of use | 99 / 100 / 100 / 100 | 1.3 s | 2.1 s | 10 ms | 0 |
| Admin | 90 / 100 / 100 / 69 | 1.9 s | 3.5 s | 0 ms | 0.011 |

### Target assessment

- Performance 90+ on every audited page: **met**.
- Accessibility 95+: **met** (100 on every page).
- Best Practices 95+: **met** (100 on every page).
- SEO 95+ on public pages: **met** (100 on every public page).
- Admin SEO is 69 because `/admin.html` is intentionally `noindex, nofollow` and disallowed in `robots.txt`; this is expected for the private portal.
- Residual CLS of `0.01–0.012` on three pages is negligible and below the 0.1 “good” threshold.

Baseline for comparison was Home `77 / 100 / 100 / 100` and Loans `84 / 100 / 100 / 100` before the performance pass.

## What changed

### Motion and interaction

- Rebuilt the loan-detail “What it covers” area as four cards with numbered marks and a paired “Typical use / Documents often discussed” card grid. Cards reveal with a staggered native `IntersectionObserver` transition, lift on hover, and stay visible with reduced motion. On mobile, the direction-aware reveal becomes a vertical reveal to avoid horizontal overflow at 320px.
- Removed GSAP/ScrollTrigger CDN choreography from all public pages and removed `https://cdnjs.cloudflare.com` from CSP.
- Added native `IntersectionObserver`/rAF motion in `public/assets/js/motion.js`: progressive reveals, staggered cards, hero entrance, scroll progress, genuine count-ups, journey sequence, statement word reveal, and desktop-only parallax.
- With `prefers-reduced-motion`, decorative motion is disabled while progress, counters, journey state, and all content remain visible and usable.
- Added hover/filter/FAQ/calculator transitions without trapping or blocking interaction.

### Performance

- Added gzip for text responses in `server.cjs` so local Lighthouse matches Vercel-style compression.
- Replaced the external Google Fonts CSS request with self-hosted Latin WOFF2 faces, preloads, and `font-display: optional`; sources documented in `docs/FONT_SOURCES.md`.
- Added an immediate-paint CSS override so primary hero copy and the LCP element never wait on JavaScript motion.
- Generated 62 WebP derivatives from existing business images (7,460,328 → 3,912,178 bytes; 3,548,150 bytes saved) and routed them through `<picture>` with JPG/PNG fallbacks. Documented in `docs/IMAGE_SOURCES.md`.
- Corrected image dimensions, added hero preload, and fixed dynamic card/detail/guide WebP routing.
- Added synchronous static fallbacks for query-driven content on guide, loan detail, privacy, and terms pages. This removed late JavaScript mount shifts: guide CLS fell from `0.201` to `0`, privacy from `0.353` to `0`, terms from `0.406` to `0`, and loan detail from `0.125` to `0`. `npm run check` now guards these fallbacks against content drift.
- Raised small supporting text to a 12px legibility floor, removing the remaining calculator Best Practices deduction.

### Responsive and accessibility

- Extended `scripts/visual-check.mjs` to 11 widths (320–1440px) and added 360/414 screenshots.
- Fixed overflow, image cropping, tap targets, and spacing across 154 layout checks with 0 failures.
- Fixed gold-on-white label contrast with `--gold-ink`.
- Changed the guide aside heading from `h3` to `h2` to correct heading order.
- Added `aria-live="polite"` to lender count and `role="status"` to the empty state.
- Fixed calculator result `dataset.value` before the reduced-motion return.

### Backend and forms

- Kept real backend enquiry/auth/session/CSRF behaviour. No success is shown unless the backend confirms it.
- Verified live enquiry `ENQ-MX0G1X7B` returned `201`, appeared in production admin API, and was marked `Contacted`.
- Verified live admin login, session, CSRF PATCH, re-read, and logout all returned `200`.
- `Website Health` remains absent from admin UI; `/api/health` remains on the server because `backend.js` uses it.

## Authenticity constraints

No public `lorem ipsum`, dummy placeholders, fake reviews, star ratings, invented rates, invented partners, or invented guarantees were introduced. No fake/sample public content was removed without replacement by published facts.

Owner confirmation is still needed before treating the following as verified claims:

- Named Google testimonials and their exact attribution/consent.
- “37 lending partners” framing and whether the directory should be described as published partners or a lender directory.
- Office/family photo usage and consent.
- Service promises such as response time, “real advisor”, free parking, nationwide/NRI reach, and zero hidden charges.

## Remaining work / blockers

1. **Deployment is paused.** No push, deploy, or production change was made. Explicit user authorization is required.
2. Production remains on the previously deployed code; these local improvements are not live yet.
3. Admin SEO 69 is expected because the portal is private/noindex.
4. Tiny residual CLS (`0.01–0.012`) remains on Loans, Guides, and Admin but is well within Lighthouse’s good range.

## Deployment checklist (requires authorization)

1. Review the local diff and confirm owner sign-offs on the authenticity items above.
2. Commit locally if not already committed.
3. Push only after explicit authorization.
4. Verify Vercel build/deployment READY.
5. Re-run live smoke checks: enquiry submission, admin login/session/CSRF, calculators, lender filters, and responsive spot checks.
6. Confirm live `robots.txt` and noindex headers remain correct.
