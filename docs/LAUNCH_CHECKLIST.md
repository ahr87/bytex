# Production launch checklist

The owner publishes manually after review. No code or workflow in this project publishes the app automatically.

## 1. Review and prepare

- [ ] Confirm the `phase-5-wip` review is approved and the portability workflow passes on the pull request.
- [ ] Review the production database schema changes before applying them. Do not run test suites against the site's development or production schema; the end-to-end suite uses a disposable schema and throwaway users.
- [ ] Review the Arabic and English privacy and terms pages with qualified counsel. The admin editor marks both pages “Requires legal review”; that note is never public.
- [ ] Confirm plan prices in the admin match the current public plans:
  - Store: 99,000 د.ع setup, 29,000 د.ع monthly, 290,000 د.ع annual.
  - Store + Growth: 199,000 د.ع setup, 59,000 د.ع monthly, 590,000 د.ع annual.

## 2. Set production secrets

Add these through the Replit **Production** Secrets environment, not in source files or GitHub Actions:

- [ ] `DATABASE_URL` — the production PostgreSQL connection.
- [ ] `SESSION_SECRET` — a long, randomly generated value.
- [ ] `NEXT_PUBLIC_SITE_URL` — `https://bytexiq.com` before building/publishing, so canonical URLs and structured data use the production domain.
- [ ] `OWNER_EMAIL` and a one-time `ADMIN_SETUP_TOKEN` — only for creating the first production owner through `/admin/setup`.

Optional, only when needed:

- [ ] `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — owner-configured lead alerts.
- [ ] `META_PIXEL_ACCESS_TOKEN` — Meta Conversions API; browser Pixel tracking still requires visitor consent.
- [ ] `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` — admin media uploads. Without them, uploads remain disabled and local repository media can be selected.

Never put production secrets in the GitHub workflow. After the first owner is created and two-factor authentication is verified, remove `ADMIN_SETUP_TOKEN` and `OWNER_EMAIL` from Production Secrets. The setup route must then refuse another owner setup.

## 3. Confirm the production recovery point before every publish

For an accessible PostgreSQL database, take a manual custom-format dump before publishing. Run this only where `DATABASE_URL` points at the intended database; never use a development URL when you mean production:

- [ ] Run `npm run db:backup` from a secured terminal with the intended `DATABASE_URL`.
- [ ] Confirm the new `backups/<UTC timestamp>.dump` file exists, then copy it to protected storage outside the repository.

For a Replit-managed production database, also check Replit's recovery controls:

- [ ] Open the production database's recovery settings and confirm point-in-time recovery (PITR) is enabled. Replit documents a default seven-day production window, but PITR can be disabled; verify the actual window displayed for this database.
- [ ] If scheduled backups are enabled for the account, confirm the most recent successful backup. Scheduled backups are optional and are not enabled by default.
- [ ] Record the time and recovery option you would use if this publish needs to be reverted. If there is no suitable recovery point, stop and resolve that before publishing.
- [ ] Create or verify a code checkpoint before changing production.

PITR restore replaces live database state. A scheduled-backup restore switches the database to that snapshot; Replit notes that recovering the displaced current state requires Support. Do not restore until the target database and consequences are clear.

References: [Replit data recovery](https://docs.replit.com/features/data-and-storage/data-recovery) and [Replit checkpoints and rollbacks](https://docs.replit.com/features/version-control/checkpoints-and-rollbacks).

The manual `pg_restore` command is destructive to matching database objects. It prints the target host and requires the explicit `CONFIRM_RESTORE=yes` flag; use it only for a deliberate recovery after reviewing the target.

## 4. Publish manually on Autoscale

- [ ] In the Replit Project Editor, open **Publish** (or **Tools → Publishing**) and select **Autoscale** under **Adjust settings**.
- [ ] Review the build command `npm run build`, run command `npm run start:production`, production Secrets, and database target. Confirm `NEXT_PUBLIC_SITE_URL` is already set to `https://bytexiq.com`.
- [ ] Replit applies the development-to-production schema diff during Publish. The production run command then performs the safe initial content seed before starting Next.js.
- [ ] Select **Publish** yourself after review. Wait for the successful build and open the generated production URL.

Do not point production at a development database. Do not run `npm run db:seed` against production; it can change seeded site content. Do not add custom schema migrations to the production build or startup command; Replit applies the managed schema during Publish.

## 5. Verify the production schema and initial content

- [ ] Review the Publish result to confirm Replit applied the schema changes successfully.
- [ ] On the first app start with no page content, `npm run start:production` runs `npm run db:seed:initial` in one transaction before `npm start`. It creates public site content and a seed marker, but never creates users/admins or touches leads/events.
- [ ] If any page or initial-seed marker already exists, the initial seed logs `content exists, skipping` and makes no content changes.
- [ ] Confirm the production startup logs show the initial seed result before Next.js starts. Do not paste the database URL into chat or commit it.
- [ ] Check `/api/health` returns HTTP 200 with `{"ok":true,"db":"ok"}`.

## 6. Create the production owner

- [ ] Open `https://bytexiq.com/admin/setup` and create the owner using the temporary setup token.
- [ ] Enroll an authenticator app and complete the required TOTP verification. Store recovery codes securely outside the app.
- [ ] Sign out, sign in again, and verify the owner dashboard.
- [ ] Remove `ADMIN_SETUP_TOKEN` and `OWNER_EMAIL` from Production Secrets. Confirm `/admin/setup` is disabled after the first owner exists.
- [ ] Create editor access only through a one-time invite link. Copy it manually and share it only with the intended editor; it expires after 48 hours and works once.

## 7. Connect `bytexiq.com` in Replit and Cloudflare

- [ ] Open **Tools → Domains** in the Project Editor and add `bytexiq.com`.
- [ ] Copy the exact **A** and **TXT** values Replit provides. Do not substitute guessed IP addresses or TXT values.
- [ ] In Cloudflare DNS, add those records as **DNS only** (grey cloud) until Replit verifies the domain.
- [ ] Keep the `replit-verify=...` TXT record in DNS permanently; Replit uses it for TLS certificate issuance and renewal.
- [ ] Add `www.bytexiq.com` separately in Replit Domains if it should resolve; use the separate A and TXT values Replit provides for that hostname.
- [ ] Wait for DNS propagation and Replit verification (which can take up to 48 hours). Confirm HTTPS works before changing any proxy setting.
- [ ] If the canonical site URL changes, update `NEXT_PUBLIC_SITE_URL` in Production Secrets and publish again so metadata and structured data are rebuilt with the correct origin.

Reference: [Replit custom domains](https://docs.replit.com/features/publishing/custom-domains).

## 8. Production smoke tests

- [ ] `https://bytexiq.com/` and `https://bytexiq.com/en` return HTTP 200 and show the correct language and direction.
- [ ] `/api/health` returns HTTP 200 and no secrets or version details.
- [ ] `/admin/login` loads; unauthenticated access to admin data remains blocked.
- [ ] `/robots.txt` allows public pages and disallows `/admin` and `/api`; `/sitemap.xml` contains published locale URLs and their alternate links.
- [ ] A missing Arabic URL and a missing `/en/...` URL show the bilingual 404 state. Trigger a controlled error only in a non-production test to check the 500 page.
- [ ] `/privacy` and `/en/privacy`, `/terms` and `/en/terms` have no public “draft” label, show a last-updated date, and link to the correct locale.
- [ ] Confirm response security headers and that public/admin flows load without Content Security Policy violations.
- [ ] In a fresh browser, verify no Meta Pixel request occurs before consent; accept consent and confirm only the configured Pixel is loaded.
- [ ] If SMTP alerts are enabled, use the owner-only test-alert action and submit a test quote. If SMTP is not configured, confirm the quote still saves.
- [ ] Check the footer shows an e-commerce licence number only when the Settings field is non-empty.
- [ ] Run Lighthouse mobile checks for `/`, `/en`, and `/about`; investigate any material regression.

## 9. Roll back if needed

- [ ] For a code/build issue, use **Checkpoints and Rollbacks** to restore the last known-good project checkpoint, verify it is compatible with the current production schema, then publish that checkpoint manually.
- [ ] For accidental production data changes, use the production database's PITR or scheduled-backup recovery controls. Confirm the target environment and recovery timestamp first; a restore can replace data and interrupt the app.
- [ ] After rollback, repeat `/`, `/en`, `/api/health`, `/admin/login`, and consent checks. Do not restore a development checkpoint into production.

Replit documents checkpoint rollback followed by a new publish; it does not document a direct deployment-version rollback. Database restore controls are separate from code checkpoints.
