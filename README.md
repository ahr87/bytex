# BYTEX Website

Arabic-first marketing website for BYTEX, an Iraqi company that builds and operates custom e-commerce stores for Instagram and WhatsApp sellers.

Phase 1 establishes the application foundation: Next.js App Router, strict TypeScript, Tailwind CSS, PostgreSQL through Drizzle, validated section content, an idempotent Arabic seed, and a plain home page rendered from database content. The admin interface, authentication flows, lead submission, event collection, and R2 uploads are not implemented in this phase.

## Requirements

- Node.js 20.9 or later
- PostgreSQL, supplied in Replit through `DATABASE_URL` or an external PostgreSQL connection string
- Cloudflare R2 is not required for Phase 1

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

Drizzle schema definitions are in `src/db/schema.ts`; generated migrations are committed in `drizzle/`.

### Admin end-to-end tests

Run `npm run test:admin:e2e` in Development. By default the suite creates a temporary schema on the development database, sets the test server's search path to that schema only, applies migrations and seed content there, creates throwaway owner/editor accounts, and drops the schema afterward. It refuses a published runtime and does not read or write the site's `public` schema.

If using a separate PostgreSQL database instead, set `TEST_DATABASE_URL` to that dedicated database named `bytex_test`. Replit-managed PostgreSQL provides one database per app and does not support `CREATE DATABASE`; do not point `TEST_DATABASE_URL` at the site's production database.

## Environment

Copy `.env.example` to `.env` for local development and replace the example PostgreSQL URL. In Replit, use the environment variables instead of committing `.env`.

- `DATABASE_URL` — PostgreSQL connection string (required for content)
- `TEST_DATABASE_URL` — dedicated `bytex_test` database URL for authenticated end-to-end tests only
- `SESSION_SECRET` — reserved for the admin-auth phase
- `NEXT_PUBLIC_SITE_URL` — canonical site origin for metadata
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` — reserved for the R2 upload phase

## Current scope limits

- No admin UI or authentication flows yet
- No public lead or analytics write routes yet
- No R2 image upload implementation yet
- The starter testimonial section is hidden until visible testimonials exist
