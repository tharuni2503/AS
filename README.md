# AS Financial Services & Solutions - website

Static marketing site for **AS Financial Services and Solutions**, Medipalli, Hyderabad, with a Node.js/Express backend for published content, enquiries, and the admin dashboard.

## Pages

- `index.html` - home (hero, offerings, EMI calculator, gallery, reviews, FAQs, visit info)
- `about.html`, `loans.html`, `contact.html`, `lenders.html`, `careers.html`, partner pages
- `guides.html` and calculator pages: EMI, balance transfer, prepayment, tenure, affordability/down-payment, buy-vs-rent, home-loan-tax-saving
- `privacy-policy.html`, `terms-of-use.html`, `404.html`
- `admin.html` - admin dashboard (requires backend auth/session)

## Run locally (backend + site)

Requires Node.js **20.12+** (the server uses `process.loadEnvFile()`).

```bash
npm install
npm start
```

Then open:
- Site: <http://localhost:3000/>
- Admin: <http://localhost:3000/admin.html>
- Health check: <http://localhost:3000/api/health> (reports `backend: "json"` or `backend: "postgres"`)

Dev mode: `npm run dev`.

## Environment variables (names only)

Copy `.env.example` to `.env` for local development. **Do not commit secrets.**

Core/runtime:
- `NODE_ENV`, `PORT`
- `DATABASE_URL` or `POSTGRES_URL` (PostgreSQL; required for durable production storage)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` (bootstrap admin; `ADMIN_PASSWORD` required in production)

Password reset email (optional but required for real email delivery):
- `APP_URL` (public base URL used to build absolute reset links)
- `RESEND_API_KEY` and `MAIL_FROM` (Resend delivery), or
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, `MAIL_FROM` (SMTP delivery)

Other integrations/security (optional, as configured):
- `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ADMIN_TO`
- `AS_TRUST_PROXY`, `AS_CLIENT_IP_SECRET`
- `AS_DATA_DIR` (local JSON store location override)
- `PGSSLMODE`, `AS_PG_SSL`, `AS_PG_SSL_VERIFY` (Postgres TLS options)

## What the backend does

- **Published content**: admin-managed content is stored server-side and served via `GET /api/content`.
- **Enquiry capture**: public forms post to `POST /api/enquiries` (validated, honeypot, rate-limited). Admin/staff can view/update/delete enquiries when authenticated.
- **Admin/CRM APIs**: role-protected, CSRF-validated endpoints for enquiries, follow-ups, notifications, users, sessions, analytics, admin collections, and exports.
- **Password reset**: secure email-link reset flow (`/api/forgot-password`, `/api/reset-password`) with one-time hashed tokens, expiry, generic responses, rate limiting, and session revocation on reset.
- **Uploads**: `POST /api/admin/uploads` (auth + role + CSRF). Local/dev stores files under `data/uploads/`. **Production/serverless uploads are intentionally disabled (503)** until durable object storage (e.g. S3/Supabase Storage/Vercel Blob) is configured.

## Data storage

- JSON fallback: `data/db.json` (auto-created) with `data/db.backup.json`; `data/` is git-ignored. Suitable for local/dev.
- PostgreSQL: used when `DATABASE_URL`/`POSTGRES_URL` is set. Schema auto-migrates on boot.
- Migrate existing JSON data to Postgres: `npm run migrate:pg` (dry run: `npm run migrate:pg:dry`).

## Deployment (Render - active)

- **Active runtime entrypoint:** `node server/index.js` (root `package.json` `start` script). This serves `site/public` and the `/api/*` routes.
- Configure environment variables in the Render dashboard (never in the repo). At minimum set production DB and admin bootstrap variables; set `APP_URL` and mail provider vars for password reset email delivery.
- After deploy, verify `GET /api/health` returns `{"ok":true,...,"backend":"postgres"}` in production.
- `robots.txt` and `sitemap.xml` in `site/public` currently reference the Render domain; update them if the public domain changes.

## Stale/secondary configs (not the active Render path)

- `vercel.json`, `site/vercel.json`, and `api/[[...route]].js` are Vercel-oriented configs. The project is deployed on Render; do not use Vercel for deployment. Keep these only if intentionally maintained, and reconcile CSP/headers with `server/index.js` before any Vercel use.
- `backend/` and `site/server.cjs` are parallel/legacy copies in this repo and are **not** the active Render entrypoint. Avoid editing them for production fixes unless explicitly migrating.

## Testing

- `node site/scripts/check.js` - static/content checks.
- `npm test` - smoke + security tests (expects server at `http://localhost:3000`).
- `npm run test:all` - full test suite.

## Static-only preview (no backend)

```bash
python -m http.server 4173
```

Then open <http://127.0.0.1:4173/>.
