# BYTEX Website

![Phase 5 portability checks](https://github.com/ahr87/bytex/actions/workflows/portability.yml/badge.svg)

Arabic-first marketing website for BYTEX, a digital brand in Iraq that designs and manages custom e-commerce stores for Instagram and WhatsApp sellers. It includes a bilingual admin panel, quote-request workflow, privacy-aware first-party analytics, consent-gated Meta tracking, and optional SMTP lead alerts.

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

The site is served on port `5000`. Cloudflare R2 uploads are optional: when R2 is not configured, uploads are disabled and admins can select existing local images.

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
  -e SESSION_SECRET="${SESSION_SECRET}" \
  -e NEXT_PUBLIC_SITE_URL='https://bytexiq.com' \
  bytex-website
```

Set `SESSION_SECRET` in the host environment to a long random value before running the command. The same runtime may also receive the optional `META_PIXEL_ACCESS_TOKEN` and SMTP variables below.

### Build outside Replit

The lockfile contains Replit's internal package mirror URLs, including a mirror-specific `/npm/` path prefix. The Docker dependency stage rewrites those resolved tarball URLs and uses the public npm registry before `npm ci`:

```sh
npm config set registry https://registry.npmjs.org/
npm config set replace-registry-host always
```

These settings and the lockfile URL rewrite are applied only inside the Docker build. The committed lockfile stays unchanged and there is no project `.npmrc`, so installs in the Replit workspace continue using its configured package registry.

## Demo stores

`/demo/perfume` and `/demo/fashion` are self-contained demo shops (`src/components/demo`; cart, checkout, and the BYTEX bar are in `shared`). Their products, prices, and orders are invented and stay in the browser tab; nothing is sent or stored. The store-designs page (`/work`) links to them through each portfolio item's URL, editable in the admin.

## Database commands

- `npm run db:generate` — generate a versioned migration after a schema change
- `npm run db:migrate` — apply committed migrations
- `npm run db:seed` — add initial content without replacing existing edits
- `npm run db:backfill:positioning` — apply the store-designs copy once per database; it replaces only untouched seed text, saves section revisions, and also runs at production startup
- `npm run db:backup` — write a custom-format dump to `./backups/` (requires PostgreSQL client tools)
- `npm run db:restore -- <file>` — restore a dump from `./backups/`; requires `CONFIRM_RESTORE=yes`
- `npm run analytics:aggregate` — roll up prior Baghdad days, then delete raw events after 90 days and leads after 24 months without updates
- `npm run test:analytics` — analytics privacy, normalization, and SMTP unit tests
- `npm run test:content` — Western-digit price formatting and SEO fallback tests
- `npm run test:backup` — test the backup output and restore safety checks without connecting to a database

Drizzle schema definitions are in `src/db/schema.ts`; generated migrations are committed in `drizzle/`.

### Admin end-to-end tests

Run `npm run test:admin:e2e` in Development. By default the suite creates a temporary schema on the development database, sets the test server's search path to that schema only, applies migrations and seed content there, creates throwaway owner/editor accounts, and drops the schema afterward. It refuses a published runtime and does not read or write the site's `public` schema. Do not use the real owner account for automated tests.

If using a separate PostgreSQL database instead, set `TEST_DATABASE_URL` to that dedicated database named `bytex_test`. Replit-managed PostgreSQL provides one database per app and does not support `CREATE DATABASE`; do not point `TEST_DATABASE_URL` at the site's development or production data.

### Daily analytics rollup

Raw event records are retained for 90 days. The daily job aggregates them in the `Asia/Baghdad` timezone into `daily_stats`, which is kept indefinitely, removes expired request-rate keys, and deletes leads with no update for 24 months along with their notes in the audit log. Owners can also delete a lead on a verified privacy request; editor accounts cannot delete leads.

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
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` — optional Cloudflare R2 uploads; local media selection remains available without them

For Gmail SMTP, use `smtp.gmail.com`, port `465` (secure), your Gmail address as `SMTP_USER` and `SMTP_FROM`, and a Google App Password as `SMTP_PASS`. Do not use the normal Gmail account password. Set the lead recipient in Admin → Settings; leaving it empty disables alerts. A test-alert button is available to the owner. Missing SMTP configuration never blocks a saved lead.

The editable Arabic and English privacy and terms pages describe the current analytics, marketing-consent, email-alert, and media-storage flows. Their editor shows an admin-only “Requires legal review” notice; no public draft label is displayed. Review the full text against applicable law before manually publishing.

## Backups and recovery

For a PostgreSQL server reachable from the shell where you run the command, set `DATABASE_URL` to the exact database you intend to back up and run:

```sh
npm run db:backup
```

The script creates `backups/<UTC timestamp>.dump` in PostgreSQL custom format. The `backups/` directory is ignored by Git and Replit deployment. It requires `pg_dump` to be installed. Keep the dump in protected storage outside the repository; it can contain personal and business data.

For Replit-managed databases, use Replit's supported recovery controls as the primary recovery option:

- Development databases can be restored from an Agent checkpoint; database recovery from a checkpoint is best effort.
- Production point-in-time recovery (PITR) and scheduled backups are managed in the database controls. Check that PITR is enabled and note the actual recovery window before each manual publish; scheduled backups are not enabled by default.
- A development checkpoint is not a production backup. Review the target environment before restoring because recovery replaces database state.

References: [Replit data recovery](https://docs.replit.com/features/data-and-storage/data-recovery) and [publishing database changes](https://docs.replit.com/features/data-and-storage/publish-database-changes).

To restore a custom-format dump, run this only from a secured environment with `DATABASE_URL` set to the intended target:

```sh
CONFIRM_RESTORE=yes npm run db:restore -- backups/<timestamp>.dump
```

The script prints the target host before it checks the confirmation flag. Without the exact `CONFIRM_RESTORE=yes` value it refuses to run. With confirmation, `pg_restore` replaces matching objects from the dump in a single transaction. Review the target and recovery consequences first; do not point it at a live database unless this is the deliberate recovery plan.

## Media asset locations

Brand illustrations, logos, and Open Graph defaults are shipped from `public/brand/`: `3d/hero-phone.webp`, `3d/security-shield.webp`, `3d/ads-growth.webp`, `3d/custom-design.webp`, `bytex-icon.svg`, and `og/{ar,en}.{svg,png}`. R2 is only for media uploaded by admins when R2 is configured; without it, the library can select existing repository images and does not accept new uploads.

## Launch checklist

See [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) for manual legal, domain, recovery, consent, and post-publish checks. The owner publishes manually; this project does not auto-publish.
