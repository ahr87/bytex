# BYTEX website

## Run locally on Replit

The web preview runs on port `5000` with `npm run dev`.

1. Set `DATABASE_URL` to the Replit PostgreSQL URL.
2. Apply the versioned schema with `npm run db:migrate`.
3. Insert the Arabic and English site content with `npm run db:seed`.
4. Start the preview with `npm run dev`.

R2 uploads are optional. When R2 is not configured, admins can select existing repository images, but new uploads are disabled.

## Database migration automation

- Replit runs `scripts/post-merge.sh` after Replit task merges. It applies Drizzle migrations to the Development database before rebuilding.
- Direct Agent commits and external GitHub pushes do not trigger that post-merge hook. After changing migrations in those flows, run the configured Replit post-merge setup or run `npm run db:migrate` against Development.
- Never run Drizzle migrations against Production. Replit Publish applies the schema diff from Development to Production.

## Project conventions

- Keep database access in server-only modules under `src/db` and `src/lib`.
- Public content is read through `getPage`; its cache uses a locale-specific `page:<locale>:<slug>` revalidation tag.
- Validate section content with the Zod schema for its section type before writing it.
- Keep visitor-facing text and content in PostgreSQL rather than React components.
- Keep the current Next.js, TypeScript, Tailwind, and Drizzle stack; do not migrate databases or add Replit-only storage.
- The initial page is Arabic and right-to-left. Use logical CSS spacing and sizing properties.
