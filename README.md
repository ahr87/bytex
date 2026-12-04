# BYTEX Website

Arabic-first marketing website for BYTEX, an Iraqi company that builds and operates custom e-commerce stores for Instagram and WhatsApp sellers. It includes a bilingual admin panel, quote-request workflow, privacy-aware first-party analytics, consent-gated Meta tracking, and optional SMTP lead alerts.

The app uses Next.js App Router, strict TypeScript, Tailwind CSS, PostgreSQL through Drizzle, validated section content, and an idempotent bilingual seed. Image uploads can use Cloudflare R2 but remain optional.

## Requirements

- Node.js 20.9 or later
- PostgreSQL, supplied in Replit through `DATABASE_URL` or an external PostgreSQL connection string
- Cloudflare R2 is optional; the site has a no-R2 fallback

## Run on Replit

1. Configure `DATABASE_URL` in the Replit environment.
2. Install dependencies with `npm ci`.
3. Apply the schema with `npm run db:migrate`.
4. Insert the starter content with `npm run db:seed`.
5. Start the preview with `npm run dev`.

The site is served on port `5000`. The R2 environment variables may remain unset until uploads are implemented.

## Run with Docker

Build the image:

```sh
docker build -t bytex-website .
```

Apply migrations and seed the same PostgreSQL database from the project checkout before the first request:

```sh
DATABASE_URL='postgresql://user:password@host:5432/bytex' npm run db:migrate
DATABASE_URL='postgresql://user:password@host:5432/bytex' npm run db:seed
```

Run the image with that reachable database:

```sh
docker run --rm -p 5000:5000 \
  -e DATABASE_URL='postgresql://user:password@host:5432/bytex' \
  -e NEXT_PUBLIC_SITE_URL='https://bytexiq.com' \
  bytex-website
```

The same runtime may also receive the optional `META_PIXEL_ACCESS_TOKEN` and SMTP variables below.

### Build outside Replit

The lockfile contains Replit's internal package mirror URLs, including a mirror-specific `/npm/` path prefix. The Docker dependency stage rewrites those resolved tarball URLs and uses the public npm registry before `npm ci`:

```sh
npm config set registry https://registry.npmjs.org/
npm config set replace-registry-host always
```

These settings and the lockfile URL rewrite are applied only inside the Docker build. The committed lockfile stays unchanged and there is no project `.npmrc`, so installs in the Replit workspace continue using its configured package registry.

## Database commands

- `npm run db:generate` — generate a versioned migration after a schema change
- `npm run db:migrate` — apply committed migrations
- `npm run db:seed` — add initial content without replacing existing edits
- `npm run analytics:aggregate` — roll up prior Baghdad days, then delete raw events older than 90 days
- `npm run test:analytics` — analytics privacy, normalization, and SMTP unit tests

Drizzle schema definitions are in `src/db/schema.ts`; generated migrations are committed in `drizzle/`.

### Admin end-to-end tests

Run `npm run test:admin:e2e` in Development. By default the suite creates a temporary schema on the development database, sets the test server's search path to that schema only, applies migrations and seed content there, creates throwaway owner/editor accounts, and drops the schema afterward. It refuses a published runtime and does not read or write the site's `public` schema. Do not use the real owner account for automated tests.

If using a separate PostgreSQL database instead, set `TEST_DATABASE_URL` to that dedicated database named `bytex_test`. Replit-managed PostgreSQL provides one database per app and does not support `CREATE DATABASE`; do not point `TEST_DATABASE_URL` at the site's development or production data.

### Daily analytics rollup

Raw event records are retained for 90 days. The daily job aggregates them in the `Asia/Baghdad` timezone into `daily_stats`, which is kept indefinitely, and removes expired request-rate keys.

- **Replit Autoscale:** create a separate Scheduled Deployment with the command `npm run analytics:aggregate`, scheduled once daily. Do not start a cron loop inside each Autoscale instance.
- **Plain Docker host:** schedule `npm run analytics:aggregate` once daily from the application checkout, with the same protected `DATABASE_URL` environment used by the app. For a cron host set to UTC, `21:15` UTC is `00:15` the next day in Baghdad.

The admin dashboard is available to owners and editors and supports 7-, 30-, and 90-day reports. Period visitor totals are summed daily unique visitor counts (visitor-days), not cross-period deduplicated people.

## Environment

Copy `.env.example` to `.env` for local development and replace the example PostgreSQL URL. In Replit, use the environment variables instead of committing `.env`.

- `DATABASE_URL` — PostgreSQL connection string (required for content)
- `TEST_DATABASE_URL` — dedicated `bytex_test` database URL for authenticated end-to-end tests only
- `SESSION_SECRET` — required for admin authentication and privacy-preserving visitor hashes
- `NEXT_PUBLIC_SITE_URL` — canonical site origin for metadata
- `META_PIXEL_ACCESS_TOKEN` — optional Meta Conversions API token; Pixel events require visitor consent
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — optional SMTP delivery for owner-configured lead alerts
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` — reserved for the R2 upload phase

For Gmail SMTP, use `smtp.gmail.com`, port `465` (secure), your Gmail address as `SMTP_USER` and `SMTP_FROM`, and a Google App Password as `SMTP_PASS`. Do not use the normal Gmail account password. Set the lead recipient in Admin → Settings; leaving it empty disables alerts. A test-alert button is available to the owner. Missing SMTP configuration never blocks a saved lead.

The editable Arabic and English privacy-page drafts state that first-party analytics does not use cookies or third-party trackers, and Meta tracking is loaded only after consent. Review the drafts against the business's legal requirements before publication.
