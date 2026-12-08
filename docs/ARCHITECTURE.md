# Architecture (authoritative)

## Active deployment (Render)

- **Runtime/entrypoint:** `node server/index.js` (root `package.json` -> `main: server/index.js`, `start` script).
- **Static site served by backend:** `site/public/` (HTML/CSS/JS/assets). `server/index.js` serves static files and maps clean URLs to `*.html`.
- **API:** same Express app in `server/index.js` under `/api/*` (auth, enquiries, follow-ups, notifications, admin collections, users/sessions, analytics, uploads, content, health).
- **Data store:** `server/store.js` selects Postgres (`server/store-pg.js`) when `DATABASE_URL`/`POSTGRES_URL` is set; otherwise JSON store (`server/store-json.js`, `data/db.json`). Production should use Postgres.
- **Migrations:** `server/migrations/*.sql` (auto-run by Postgres store on boot). Pending: `server/migrations-pending/007_notifications.sql`.
- **Auth/security:** `server/auth.js` (scrypt passwords, session cookie + bearer, CSRF token, reset tokens). `server/index.js` applies headers/CSP, rate limits, role/CSRF guards, SSRF-safe URL handling (`server/url-safety.js`).
- **Email:** `server/mailer.js` (Resend preferred, SMTP fallback) used for password reset links.

## Frontend structure

- Pages: `site/public/*.html` (public pages + `admin.html`).
- Shared JS: `site/public/assets/js/` (`site.js` boot, `components.js` chrome, `content.js`/published-content adapter, `pages.js`, `render.js`, `calculators.js`/`finance.js`, `admin.js`, `backend.js`, etc.).
- Shared CSS: `site/public/assets/css/` (`core.css`, `pages.css`, `admin.css`, etc.).

## Secondary/legacy (not active Render path)

- `backend/` — older/parallel backend+frontend copy (has its own package/tests). Not the Render entrypoint; do not use for production fixes.
- `site/server.cjs` and `site/package.json` — standalone static/proxy server for the `site/` package. Not the Render entrypoint.
- `vercel.json`, `site/vercel.json`, `api/[[...route]].js` — Vercel deployment/config artifacts. Render is the active deployment; these are stale unless intentionally maintained.

## Change safety

- Make production fixes in `server/` and/or `site/public/` (active path).
- Do not delete/archive secondary copies without explicit approval.
- Do not commit secrets; Render env vars are dashboard-managed.
