# Gaming Studio

Next.js App Router site for localized studio services and concept work, accounts, saved concepts, inquiries, newsletter subscriptions, and studio administration.

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set a unique `JWT_SECRET` with at least 32 random bytes, a PostgreSQL `DATABASE_URL`, and `APP_URL`.
3. Run `npm run db:setup` to apply the idempotent schema in `db/schema.sql`.
4. If importing the ignored local `data/store.json`, run `npm run db:migrate-local` once after reviewing the source data and target database.
5. Configure SMTP values if password-reset and unsubscribe links should be delivered by email.
6. Run `npm run dev`.

Passwords use bcrypt. Sessions use signed seven-day `HttpOnly`, `SameSite=Lax`, `Secure` in production cookies. Saved records and inquiries are selected by the verified session user ID. Admin access is granted by a database `role='admin'` or an exact address in the server-only `ADMIN_EMAILS` variable.

## Database and deployment

`lib/store.js` is the PostgreSQL data layer and uses the `pg` pool with parameterized queries. There is no JSON or in-memory persistence fallback. Without `DATABASE_URL`, database-backed routes return safe service errors and `/api/health` returns `503`.

Before deploying to Vercel:

1. Provision managed PostgreSQL (for example, Neon) and use its TLS-enabled connection string.
2. Set `DATABASE_URL`, `JWT_SECRET`, `APP_URL`, and `ADMIN_EMAILS` in Vercel project settings. Set `ADMIN_EMAILS` to a comma-separated list of admin account addresses, or update the relevant user row’s role to `admin`.
3. Run `npm run db:setup` once against the target database. To preserve local data, run `npm run db:migrate-local` once with the old `data/store.json` and the target `DATABASE_URL` available.
4. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `CONTACT_TO_EMAIL` for inquiry, password-reset, and newsletter unsubscribe email delivery.
5. Move the process-local rate limiter to a shared service such as managed Redis before relying on rate limits across Vercel instances.

Never commit `.env.local` or `data/store.json`. Reset tokens are stored as SHA-256 hashes, expire after 30 minutes, and are single-use; reset increments the user auth version and invalidates prior sessions.

## Checks

- `npm test`
- `npm run lint`
- `npm run build`
