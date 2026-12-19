import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { cp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import https from "node:https";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { chromium } from "playwright-core";

const { Pool } = pg;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationScript = "db:migrate";
const testTimeoutMs = 480_000;

class CookieJar {
  values = new Map();

  capture(response) {
    const cookies =
      typeof response.headers.getSetCookie === "function"
        ? response.headers.getSetCookie()
        : [response.headers.get("set-cookie")].filter(Boolean);
    for (const cookie of cookies) {
      const [pair, ...attributes] = cookie.split(";");
      const separator = pair.indexOf("=");
      if (separator < 1) continue;
      const name = pair.slice(0, separator).trim();
      const value = pair.slice(separator + 1).trim();
      const expired = attributes.some((attribute) =>
        /^\s*max-age=0\s*$/i.test(attribute),
      );
      if (expired || !value) this.values.delete(name);
      else this.values.set(name, value);
    }
  }

  header() {
    return [...this.values]
      .map(([name, value]) => `${name}=${value}`)
      .join("; ");
  }
}

function safeOutput(value) {
  return String(value).replace(
    /postgres(?:ql)?:\/\/[^\s]+/gi,
    "[database URL redacted]",
  );
}

function runCommand(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk) => {
      output = `${output}${chunk}`.slice(-20_000);
    });
    child.stderr.on("data", (chunk) => {
      output = `${output}${chunk}`.slice(-20_000);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(output);
      else
        reject(
          new Error(`${command} exited with ${code}: ${safeOutput(output)}`),
        );
    });
  });
}

function stopChild(child, timeoutMs = 8_000) {
  return new Promise((resolve) => {
    if (!child || child.exitCode !== null) return resolve();
    const timeout = setTimeout(() => {
      child.kill("SIGKILL");
    }, timeoutMs);
    child.once("close", () => {
      clearTimeout(timeout);
      resolve();
    });
    child.kill("SIGTERM");
  });
}

async function findFreePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const port = address.port;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
}

function testFetch(url, options = {}) {
  return new Promise((resolve, reject) => {
    const request = https.request(
      new URL(url),
      {
        method: options.method ?? "GET",
        headers: Object.fromEntries(options.headers?.entries() ?? []),
        rejectUnauthorized: false,
        signal: options.signal,
      },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => {
          const headers = new Headers();
          for (const [key, value] of Object.entries(response.headers)) {
            if (Array.isArray(value)) {
              for (const item of value) headers.append(key, item);
            } else if (value !== undefined) {
              headers.set(key, value);
            }
          }
          resolve({
            status: response.statusCode ?? 0,
            headers,
            text: async () => Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );
    request.on("error", reject);
    if (options.body !== undefined) {
      if (typeof options.body !== "string" && !Buffer.isBuffer(options.body)) {
        reject(
          new TypeError("The isolated test client expects a string body."),
        );
        request.destroy();
        return;
      }
      request.write(options.body);
    }
    request.end();
  });
}

function decodeBase32(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = secret.toUpperCase().replace(/=+$/u, "");
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const character of clean) {
    const index = alphabet.indexOf(character);
    if (index < 0) throw new Error("Invalid TOTP secret encoding.");
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function codeFromTotpUri(uri) {
  const secret = new URL(uri).searchParams.get("secret");
  assert.ok(secret, "TOTP URI did not include a secret.");
  const key = decodeBase32(secret);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

async function waitForServer(child, origin, getLogs) {
  const deadline = Date.now() + 90_000;
  let lastError = "";
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Test server exited early: ${safeOutput(getLogs())}`);
    }
    try {
      const response = await testFetch(`${origin}/admin/setup`, {
        redirect: "manual",
        signal: AbortSignal.timeout(5_000),
      });
      if (response.status === 200) return;
      lastError = `setup returned ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "fetch failed";
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(
    `Test server did not become ready (${lastError}): ${safeOutput(getLogs())}`,
  );
}

function apiClient(origin, jar) {
  return async (route, options = {}) => {
    const headers = new Headers({ origin, ...(options.headers ?? {}) });
    if (jar.header()) headers.set("cookie", jar.header());
    let body = options.body;
    if (
      body !== undefined &&
      !(body instanceof FormData) &&
      typeof body !== "string"
    ) {
      body = JSON.stringify(body);
      headers.set("content-type", "application/json");
    }
    const method = options.method ?? "GET";
    let response;
    try {
      response = await testFetch(`${origin}${route}`, {
        method,
        headers,
        body,
        redirect: "manual",
        signal: AbortSignal.timeout(60_000),
      });
    } catch (error) {
      throw new Error(
        `${method} ${route} failed: ${error instanceof Error ? error.message : "request failed"}`,
        { cause: error },
      );
    }
    jar.capture(response);
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // Keep non-JSON error pages opaque so no secrets or personal data are emitted.
    }
    return { response, data };
  };
}

async function enableTotp(api, password) {
  const enabled = await api("/api/auth/two-factor/enable", {
    method: "POST",
    body: { password, method: "totp" },
  });
  assert.equal(enabled.response.status, 200, "TOTP enrollment should start.");
  assert.equal(enabled.data?.method, "totp");
  assert.ok(Array.isArray(enabled.data?.backupCodes));
  assert.equal(enabled.data.backupCodes.length, 10);
  const uri = enabled.data.totpURI;
  assert.match(uri, /^otpauth:\/\//u);

  const verified = await api("/api/auth/two-factor/verify-totp", {
    method: "POST",
    body: { code: codeFromTotpUri(uri) },
  });
  assert.equal(
    verified.response.status,
    200,
    "The generated TOTP should verify.",
  );
  return uri;
}

function makeHero(headline, leadText) {
  return {
    headline,
    subline: leadText,
    primaryCta: { text: "Open", href: "#contact" },
    secondaryCta: { text: "Details", href: "/details" },
  };
}

async function queryPageSection(pool, slug, locale) {
  const result = await pool.query(
    `SELECT p.id AS page_id, p.title, p.locale, s.id AS section_id,
            s.content->>'headline' AS headline
       FROM pages p
       JOIN sections s ON s.page_id = p.id
      WHERE p.slug = $1 AND p.locale = $2
      ORDER BY s.sort_order, s.id
      LIMIT 1`,
    [slug, locale],
  );
  return result.rows[0] ?? null;
}

test(
  "admin security, media fallback, publishing, and revisions use throwaway accounts",
  { timeout: testTimeoutMs },
  async (t) => {
    assert.notEqual(
      process.env.NODE_ENV,
      "production",
      "Tests refuse production mode.",
    );
    assert.notEqual(
      process.env.REPLIT_DEPLOYMENT,
      "1",
      "Tests refuse to run inside a published app.",
    );
    const testDatabaseConnection =
      process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    assert.ok(
      testDatabaseConnection,
      "Set TEST_DATABASE_URL to bytex_test or use the Development database with temporary-schema isolation.",
    );
    const testDatabaseUrl = new URL(testDatabaseConnection);
    if (process.env.TEST_DATABASE_URL) {
      assert.equal(
        testDatabaseUrl.pathname.slice(1),
        "bytex_test",
        "TEST_DATABASE_URL must target the dedicated bytex_test database.",
      );
    }

    const schemaName = `bytex_admin_e2e_${randomUUID().replaceAll("-", "")}`;
    assert.match(schemaName, /^bytex_admin_e2e_[a-f0-9]+$/u);
    const basePool = new Pool({
      connectionString: testDatabaseUrl.toString(),
      max: 1,
    });
    const nextEnvFile = path.join(root, "next-env.d.ts");
    const originalNextEnv = await readFile(nextEnvFile).catch(() => null);
    const tsconfigFile = path.join(root, "tsconfig.json");
    const originalTsconfig = await readFile(tsconfigFile).catch(() => null);
    const distDir = ".next-admin-e2e";
    let databasePool;
    let testServer;
    let distCreated = false;

    try {
      await basePool.query(`CREATE SCHEMA "${schemaName}"`);

      const isolatedUrl = new URL(testDatabaseUrl);
      isolatedUrl.searchParams.set("options", `-c search_path=${schemaName}`);
      const databaseUrl = isolatedUrl.toString();
      databasePool = new Pool({ connectionString: databaseUrl, max: 3 });
      const schemaCheck = await databasePool.query(
        "SELECT current_schema() AS name",
      );
      assert.equal(
        schemaCheck.rows[0]?.name,
        schemaName,
        "All test DB connections must resolve to the disposable schema.",
      );
      const searchPathCheck = await databasePool.query(
        "SELECT current_schemas(false) AS schemas",
      );
      assert.equal(
        searchPathCheck.rows[0]?.schemas,
        `{${schemaName}}`,
        "The site's public schema must not be on the test search path.",
      );

      const isolatedEnv = { ...process.env, DATABASE_URL: databaseUrl };
      for (const key of [
        "OWNER_EMAIL",
        "ADMIN_SETUP_TOKEN",
        "SESSION_SECRET",
        "R2_ACCOUNT_ID",
        "R2_ACCESS_KEY_ID",
        "R2_SECRET_ACCESS_KEY",
        "R2_BUCKET",
        "R2_PUBLIC_URL",
      ]) {
        delete isolatedEnv[key];
      }
      const migrationDirectory = path.join(root, distDir, "migrations");
      await cp(path.join(root, "drizzle"), migrationDirectory, {
        recursive: true,
      });
      for (const file of await readdir(migrationDirectory)) {
        if (!file.endsWith(".sql")) continue;
        const migrationPath = path.join(migrationDirectory, file);
        const sql = await readFile(migrationPath, "utf8");
        await writeFile(
          migrationPath,
          sql.replaceAll('"public".', `"${schemaName}".`),
        );
      }
      isolatedEnv.DRIZZLE_MIGRATIONS_DIR = `${distDir}/migrations`;
      isolatedEnv.DRIZZLE_MIGRATIONS_SCHEMA = schemaName;
      await runCommand("npm", ["run", migrationScript], isolatedEnv);
      const migratedTable = await databasePool.query(
        "SELECT to_regclass('site_settings') AS table_name",
      );
      assert.ok(
        migratedTable.rows[0]?.table_name,
        "Migrations must create tables in the disposable schema.",
      );
      await runCommand("npm", ["run", "db:seed:initial"], isolatedEnv);
      const seedCountsQuery = `SELECT
         (SELECT count(*)::int FROM pages) AS pages,
         (SELECT count(*)::int FROM sections) AS sections,
         (SELECT count(*)::int FROM plans) AS plans,
         (SELECT count(*)::int FROM addons) AS addons,
         (SELECT count(*)::int FROM faqs) AS faqs,
         (SELECT count(*)::int FROM portfolio_items) AS portfolio_items,
         (SELECT count(*)::int FROM testimonials) AS testimonials,
         (SELECT count(*)::int FROM site_settings) AS site_settings,
         (SELECT count(*)::int FROM users) AS users,
         (SELECT count(*)::int FROM admins) AS admins,
         (SELECT count(*)::int FROM leads) AS leads,
         (SELECT count(*)::int FROM events) AS events,
         (SELECT count(*)::int FROM initial_seed_markers) AS seed_markers`;
      const seedTableCounts = await databasePool.query(seedCountsQuery);
      const repeatedSeedOutput = await runCommand(
        "npm",
        ["run", "db:seed:initial"],
        isolatedEnv,
      );
      assert.match(repeatedSeedOutput, /content exists, skipping/u);
      const countsAfterRepeat = await databasePool.query(seedCountsQuery);
      assert.deepEqual(countsAfterRepeat.rows, seedTableCounts.rows);
      for (const table of [
        "pages",
        "sections",
        "plans",
        "addons",
        "faqs",
        "portfolio_items",
        "site_settings",
      ]) {
        assert.ok(
          seedTableCounts.rows[0][table] > 0,
          `${table} should be seeded.`,
        );
      }
      assert.equal(seedTableCounts.rows[0].users, 0);
      assert.equal(seedTableCounts.rows[0].admins, 0);
      assert.equal(seedTableCounts.rows[0].leads, 0);
      assert.equal(seedTableCounts.rows[0].events, 0);
      assert.equal(seedTableCounts.rows[0].seed_markers, 1);
      const legacyArabicPrivacyBody =
        "هذه مسودة أولية قابلة للتحرير وليست نصًا قانونيًا نهائيًا. نستخدم تحليلات داخلية للطرف الأول لقياس زيارات الصفحات والتفاعل مع الموقع؛ لا تعتمد هذه التحليلات على ملفات ارتباط أو أدوات تتبع تابعة لجهات خارجية. لا يُحمّل Meta Pixel ولا تُرسل إليه أحداث التحويل إلا بعد موافقتك الصريحة عبر خيار «قبول»؛ يمكنك رفضه أو تغيير اختيارك من «إعدادات ملفات الارتباط» في التذييل. عند الموافقة فقط، قد نرسل إلى Meta أحداثًا مرتبطة بالزيارة أو التواصل، مع معرّفات ومعلومات اتصال مجزأة تشفيريًا لأغراض قياس الإعلانات. نحتفظ بأحداث التحليلات الخام لمدة 90 يومًا ثم نحذفها، ونبقي ملخصات إحصائية يومية. تُستخدم بيانات نموذج الطلب للرد عليك ومتابعة طلبك، وقد تُرسل تفاصيله إلى بريد تنبيهات المالك إذا فُعّلت هذه الميزة. لا ترسل كلمات مرور أو بيانات دفع عبر النموذج. راجع واعتمد هذه المسودة بما يتوافق مع القوانين المعمول بها قبل النشر النهائي.";
      const legalSeedKeys = [
        "privacy:privacy_draft",
        "terms:terms_draft",
        "en:privacy:privacy_draft",
        "en:terms:terms_draft",
      ];
      const originalLegalSections = await databasePool.query(
        `SELECT seed_key, content->>'title' AS title, content->>'body' AS body
         FROM sections
         WHERE seed_key = ANY($1::text[])`,
        [legalSeedKeys],
      );
      assert.equal(originalLegalSections.rowCount, legalSeedKeys.length);
      const originalLegalBySeedKey = new Map(
        originalLegalSections.rows.map((row) => [row.seed_key, row]),
      );

      await databasePool.query(
        `UPDATE sections
         SET updated_at = '2026-12-14T00:00:00Z'
         WHERE seed_key = ANY($1::text[])`,
        [legalSeedKeys],
      );

      await databasePool.query(
        `UPDATE sections
         SET content = jsonb_build_object('title', $1::text, 'body', $2::text),
             updated_at = '2026-12-02T09:51:08.504Z'
         WHERE seed_key = 'privacy:privacy_draft'`,
        ["مسودة قابلة للتحرير", legacyArabicPrivacyBody],
      );
      await databasePool.query(
        `UPDATE pages
         SET seo_description = $1::text
         WHERE slug = 'privacy' AND locale = 'ar'`,
        ["مسودة سياسة الخصوصية لمراجعتها وتعديلها قبل النشر الرسمي."],
      );
      await databasePool.query(
        `UPDATE sections
         SET content = jsonb_build_object(
               'title', 'Draft for review',
               'body', 'An editor changed this privacy text before the backfill.'
             ),
             updated_at = '2026-12-03T07:05:32.592Z'
         WHERE seed_key = 'en:privacy:privacy_draft'`,
      );
      const oldArabicTrackingCopy =
        "لا يُحمّل Meta Pixel ولا نرسل أحداثًا إلى Meta قبل موافقتك على ملفات التسويق. بعد الموافقة قد تستقبل Meta حدث الزيارة أو التواصل ورابط الصفحة ومعرّفًا مجزأ؛ وعند إرسال طلب قد يصلها رقم الهاتف بعد تجزئته. يمكنك الرفض أو تغيير اختيارك من إعدادات ملفات الارتباط في التذييل. رفض ملفات التسويق لا يمنع إرسال الطلب.";
      const newArabicTrackingCopy =
        "يعمل Meta Pixel وقياس التحويلات عبر الخادم افتراضيًا لقياس الإعلانات. عند استخدامهما، قد تستقبل Meta الحدث ورابط الصفحة وعنوان IP ومعلومات المتصفح وملفي الارتباط _fbp و_fbc عند توفرهما ومعرّفًا مجزأ؛ وعند إرسال طلب قد تستقبل رقم الهاتف بعد تجزئته. يمكنك إيقاف Meta Pixel وإرسال الأحداث إلى Meta باختيار «رفض» في التنبيه أو إعدادات ملفات الارتباط؛ تجاهل التنبيه يبقي القياس مفعّلًا. التحليلات الداخلية للطرف الأول مستقلة عن هذا الاختيار، ورفض القياس لا يمنع إرسال الطلب.";
      await databasePool.query(
        `UPDATE sections
         SET content = jsonb_set(
               content,
               '{body}',
               to_jsonb($1::text),
               true
             )
         WHERE seed_key = 'privacy:privacy_draft'`,
        [
          `Admin-edited introduction.\n\n${oldArabicTrackingCopy}\n\nAdmin-edited ending.`,
        ],
      );
      await databasePool.query(
        `UPDATE pages
         SET seo_description = $1::text
         WHERE slug = 'privacy' AND locale = 'en'`,
        ["A draft privacy policy for review and approval before publication."],
      );

      await t.test(
        "legal backfill replaces exact placeholders and preserves edits",
        async () => {
          const snapshotLegalRows = async () =>
            databasePool.query(
              `SELECT seed_key, content::text AS content,
                      content->>'title' AS title,
                      content->>'body' AS body,
                      updated_at::text AS updated_at
               FROM sections
               WHERE seed_key = ANY($1::text[])
               ORDER BY seed_key`,
              [legalSeedKeys],
            );
          const snapshotLegalPages = async () =>
            databasePool.query(
              `SELECT slug, locale::text AS locale, seo_description
               FROM pages
               WHERE slug IN ('privacy', 'terms')
               ORDER BY slug, locale`,
            );

          const firstOutput = await runCommand(
            "npm",
            ["run", "db:backfill:legal"],
            isolatedEnv,
          );
          assert.match(firstOutput, /Legal content backfill complete:/u);

          const firstSections = await snapshotLegalRows();
          const firstPages = await snapshotLegalPages();
          const firstBySeedKey = new Map(
            firstSections.rows.map((row) => [row.seed_key, row]),
          );
          const restoredArabicPrivacy = firstBySeedKey.get(
            "privacy:privacy_draft",
          );
          const originalArabicPrivacy = originalLegalBySeedKey.get(
            "privacy:privacy_draft",
          );
          assert.equal(restoredArabicPrivacy?.title, originalArabicPrivacy?.title);
          assert.equal(
            restoredArabicPrivacy?.body,
            `Admin-edited introduction.\n\n${newArabicTrackingCopy}\n\nAdmin-edited ending.`,
          );

          const editedEnglishPrivacy = firstBySeedKey.get(
            "en:privacy:privacy_draft",
          );
          assert.equal(
            editedEnglishPrivacy?.title,
            originalLegalBySeedKey.get("en:privacy:privacy_draft")?.title,
          );
          assert.equal(
            editedEnglishPrivacy?.body,
            "An editor changed this privacy text before the backfill.",
          );

          const secondOutput = await runCommand(
            "npm",
            ["run", "db:backfill:legal"],
            isolatedEnv,
          );
          assert.match(
            secondOutput,
            /Legal content backfill complete: 0 sections, 0 page descriptions, and 0 saved drafts updated\./u,
          );
          assert.deepEqual((await snapshotLegalRows()).rows, firstSections.rows);
          assert.deepEqual((await snapshotLegalPages()).rows, firstPages.rows);
        },
      );

      const port = await findFreePort();
      const origin = `https://127.0.0.1:${port}`;
      const testOwnerEmail = `owner-${randomUUID()}@example.invalid`;
      const testEditorEmail = `editor-${randomUUID()}@example.invalid`;
      const expiredEditorEmail = `expired-${randomUUID()}@example.invalid`;
      const ownerPassword = `Test-${randomBytes(30).toString("base64url")}`;
      const editorPassword = `Test-${randomBytes(30).toString("base64url")}`;
      const setupToken = randomBytes(48).toString("base64url");
      const testSessionSecret = randomBytes(48).toString("base64url");
      const childEnv = { ...process.env };
      for (const key of [
        "R2_ACCOUNT_ID",
        "R2_ACCESS_KEY_ID",
        "R2_SECRET_ACCESS_KEY",
        "R2_BUCKET",
        "R2_PUBLIC_URL",
        "META_PIXEL_ACCESS_TOKEN",
        "SMTP_HOST",
        "SMTP_PORT",
        "SMTP_USER",
        "SMTP_PASS",
        "SMTP_FROM",
      ]) {
        delete childEnv[key];
      }
      Object.assign(childEnv, {
        DATABASE_URL: databaseUrl,
        NODE_ENV: "development",
        NEXT_DIST_DIR: distDir,
        NEXT_PUBLIC_SITE_URL: origin,
        ADMIN_E2E_TEST: "1",
        PORT: String(port),
        SESSION_SECRET: testSessionSecret,
        OWNER_EMAIL: testOwnerEmail,
        ADMIN_SETUP_TOKEN: setupToken,
      });
      if (process.env.CSP_REPORT_ONLY === "1") {
        childEnv.CSP_REPORT_ONLY = "1";
      } else {
        delete childEnv.CSP_REPORT_ONLY;
      }
      childEnv.REPLIT_DEV_DOMAIN = `127.0.0.1:${port}`;
      let serverOutput = "";
      distCreated = true;
      const testCertKey = path.join(root, distDir, "test-key.pem");
      const testCert = path.join(root, distDir, "test-cert.pem");
      await runCommand(
        "openssl",
        [
          "req",
          "-x509",
          "-newkey",
          "rsa:2048",
          "-nodes",
          "-keyout",
          testCertKey,
          "-out",
          testCert,
          "-subj",
          "/CN=127.0.0.1",
          "-days",
          "1",
          "-addext",
          "subjectAltName=IP:127.0.0.1",
        ],
        isolatedEnv,
      );
      testServer = spawn(
        process.execPath,
        [
          path.join(root, "node_modules/next/dist/bin/next"),
          "dev",
          "--webpack",
          "--experimental-https",
          "--experimental-https-key",
          testCertKey,
          "--experimental-https-cert",
          testCert,
          "--hostname",
          "127.0.0.1",
          "--port",
          String(port),
        ],
        { cwd: root, env: childEnv, stdio: ["ignore", "pipe", "pipe"] },
      );
      testServer.stdout.on("data", (chunk) => {
        serverOutput = `${serverOutput}${chunk}`.slice(-20_000);
      });
      testServer.stderr.on("data", (chunk) => {
        serverOutput = `${serverOutput}${chunk}`.slice(-20_000);
      });
      await waitForServer(testServer, origin, () => serverOutput);
      await t.test(
        "legal seed replaces only exact legacy bodies and preserves edited copy",
        async () => {
          const legalRows = await databasePool.query(
            `SELECT p.locale::text AS locale, p.slug,
                    p.seo_description, s.content->>'title' AS title,
                    s.content->>'body' AS body,
                    to_char(s.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS updated_day
             FROM pages p
             JOIN sections s ON s.page_id = p.id
             WHERE p.slug IN ('privacy', 'terms')
               AND p.locale::text IN ('ar', 'en')
             ORDER BY p.locale, p.slug`,
          );
          assert.equal(legalRows.rowCount, 4);
          for (const row of legalRows.rows) {
            assert.equal(row.updated_day, "2026-12-14");
          }
          const migratedArabic = legalRows.rows.find(
            (row) => row.locale === "ar" && row.slug === "privacy",
          );
          assert.equal(migratedArabic?.title, "خصوصيتك وبياناتك");
          assert.ok(
            migratedArabic?.body.startsWith("Admin-edited introduction.\n\n"),
          );
          assert.ok(
            migratedArabic?.body.includes(newArabicTrackingCopy),
            "The backfill should update the old tracking notice without replacing edited copy.",
          );
          assert.ok(migratedArabic?.body.endsWith("\n\nAdmin-edited ending."));
          assert.equal(
            migratedArabic?.seo_description,
            "كيف تستخدم بايتكس بيانات الطلبات والتحليلات وملفات الارتباط وخيار رفض قياس الإعلانات.",
          );

          const preservedEnglish = legalRows.rows.find(
            (row) => row.locale === "en" && row.slug === "privacy",
          );
          assert.equal(
            preservedEnglish?.body,
            "An editor changed this privacy text before the backfill.",
          );
          assert.equal(preservedEnglish?.title, "Your privacy and data");
          assert.equal(
            preservedEnglish?.seo_description,
            "How BYTEX handles requests, analytics, cookies, and advertising opt-out.",
          );
        },
      );
      const restoreRouteWarmup = await testFetch(
        `${origin}/api/admin/sections/1/restore`,
        { method: "GET", signal: AbortSignal.timeout(120_000) },
      );
      assert.equal(
        restoreRouteWarmup.status,
        405,
        "The section revision restore route should compile before tests begin.",
      );

      await t.test("health, security headers, and crawler routes", async () => {
        const headerName =
          process.env.CSP_REPORT_ONLY === "1"
            ? "content-security-policy-report-only"
            : "content-security-policy";
        const adminLogin = await testFetch(`${origin}/admin/login`);
        assert.ok([200, 307].includes(adminLogin.status));
        assert.match(adminLogin.headers.get("x-robots-tag") ?? "", /noindex/u);
        const adminPolicy = adminLogin.headers.get(headerName) ?? "";
        assert.ok(adminPolicy.length > 0);
        assert.doesNotMatch(adminPolicy, /facebook\.com/u);
        const adminApi = await testFetch(`${origin}/api/admin/users`);
        assert.ok([401, 403].includes(adminApi.status));
        assert.match(adminApi.headers.get("cache-control") ?? "", /no-store/u);
        assert.match(adminApi.headers.get("x-robots-tag") ?? "", /noindex/u);

        const health = await testFetch(`${origin}/api/health`);
        assert.equal(health.status, 200);
        assert.deepEqual(JSON.parse(await health.text()), {
          ok: true,
          db: "ok",
        });

        for (const pathName of [
          "/about",
          "/en/about",
          "/privacy",
          "/en/privacy",
          "/terms",
          "/en/terms",
        ]) {
          const publicPage = await testFetch(`${origin}${pathName}`);
          assert.equal(
            publicPage.status,
            200,
            `${pathName} should render successfully.`,
          );
        }

        const icon = await testFetch(`${origin}/brand/bytex-icon.svg`);
        assert.equal(icon.status, 200);
        assert.equal(
          icon.headers.get("x-content-type-options"),
          "nosniff",
          "Static assets should receive the common security headers too.",
        );

        const robots = await testFetch(`${origin}/robots.txt`);
        assert.equal(robots.status, 200);
        const robotsText = await robots.text();
        assert.match(robotsText, /Disallow: \/admin/u);
        assert.match(robotsText, /Disallow: \/api/u);

        const sitemap = await testFetch(`${origin}/sitemap.xml`);
        assert.equal(sitemap.status, 200);
        const sitemapText = await sitemap.text();
        assert.match(sitemapText, /hreflang="ar"/u);
        assert.match(sitemapText, /hreflang="en"/u);
        assert.match(sitemapText, /hreflang="x-default"/u);
        assert.match(sitemapText, /\/en/u);
        assert.doesNotMatch(sitemapText, /\/admin|\/api/u);

        for (const [pathName, expectedText] of [
          ["/phase-5-missing-ar", "الصفحة غير موجودة"],
          ["/en/phase-5-missing-en", "Page not found"],
        ]) {
          const missing = await testFetch(`${origin}${pathName}`);
          assert.equal(missing.status, 404);
          const html = await missing.text();
          assert.ok(
            html.includes(expectedText),
            `The ${pathName} response should contain localized 404 copy.`,
          );
          assert.match(
            html,
            /name="robots"[^>]*noindex|noindex[^>]*name="robots"/u,
          );
        }
      });

      const ownerJar = new CookieJar();
      const ownerApi = apiClient(origin, ownerJar);
      let analyticsLeadId;

      await t.test(
        "first-owner setup closes after one account and enforces TOTP",
        async () => {
          const initialSetup = await testFetch(`${origin}/admin/setup`, {
            redirect: "manual",
          });
          assert.equal(initialSetup.status, 200);

          const created = await ownerApi("/api/auth/sign-up/email", {
            method: "POST",
            headers: { "x-bytex-setup-token": setupToken },
            body: {
              email: testOwnerEmail,
              name: "Disposable Test Owner",
              password: ownerPassword,
            },
          });
          assert.equal(created.response.status, 200);

          const beforeTotp = await ownerApi("/api/admin/users");
          assert.equal(beforeTotp.response.status, 403);
          assert.equal(beforeTotp.data?.code, "two_factor_required");

          const ownerTotpUri = await enableTotp(ownerApi, ownerPassword);
          const ownerAccess = await ownerApi("/api/admin/users");
          assert.equal(ownerAccess.response.status, 200);
          for (let index = 0; index < 10; index += 1) {
            const sessionCheck = await ownerApi("/api/auth/get-session");
            assert.equal(
              sessionCheck.response.status,
              200,
              "Ten consecutive session checks should pass for a signed-in admin.",
            );
            assert.ok(sessionCheck.data);
          }

          const setupAfter = await testFetch(`${origin}/admin/setup`, {
            redirect: "manual",
          });
          assert.equal(setupAfter.status, 404);
          const secondOwnerAttempt = await apiClient(origin, new CookieJar())(
            "/api/auth/sign-up/email",
            {
              method: "POST",
              headers: { "x-bytex-setup-token": setupToken },
              body: {
                email: testOwnerEmail,
                name: "Second Owner Attempt",
                password: ownerPassword,
              },
            },
          );
          assert.equal(secondOwnerAttempt.response.status, 404);

          const loginJar = new CookieJar();
          const loginApi = apiClient(origin, loginJar);
          const signIn = await loginApi("/api/auth/sign-in/email", {
            method: "POST",
            body: { email: testOwnerEmail, password: ownerPassword },
          });
          assert.equal(signIn.response.status, 200);
          assert.equal(signIn.data?.twoFactorRedirect, true);
          const blockedUntilCode = await loginApi("/api/admin/users");
          assert.ok([401, 403].includes(blockedUntilCode.response.status));
          const loginVerified = await loginApi(
            "/api/auth/two-factor/verify-totp",
            {
              method: "POST",
              body: { code: codeFromTotpUri(ownerTotpUri) },
            },
          );
          assert.equal(loginVerified.response.status, 200);
          const unlocked = await loginApi("/api/admin/users");
          assert.equal(unlocked.response.status, 200);
        },
      );

      await t.test(
        "public client navigation opens both home page editors",
        async () => {
          await databasePool.query(
            "UPDATE pages SET seo_title = '', seo_description = '' WHERE slug = 'home' AND locale = 'ar'",
          );
          await databasePool.query(
            "UPDATE site_settings SET default_seo_title = $1, default_seo_description = $2 WHERE id = 1",
            ["Disposable default title", "Disposable default description"],
          );
          const homePages = await databasePool.query(
            "SELECT id, title, locale FROM pages WHERE slug = 'home'",
          );
          const homeArabic = homePages.rows.find(
            (page) => page.locale === "ar",
          );
          const homeEnglish = homePages.rows.find(
            (page) => page.locale === "en",
          );
          assert.ok(homeArabic?.id && homeEnglish?.id);

          const browser = await chromium.launch({
            executablePath: "/repl/tools/bin/chromium",
            headless: true,
            args: [
              "--no-sandbox",
              "--disable-extensions",
              "--disable-dev-shm-usage",
              "--disable-gpu",
              "--no-zygote",
              "--renderer-process-limit=2",
            ],
          });
          try {
            const context = await browser.newContext({
              ignoreHTTPSErrors: true,
              viewport: { width: 1280, height: 900 },
            });
            await context.addCookies(
              [...ownerJar.values].map(([name, value]) => ({
                name,
                value,
                url: origin,
                secure: true,
                httpOnly: true,
                sameSite: "Lax",
              })),
            );
            const page = await context.newPage();
            await page.addInitScript(() => {
              const key = "bytex-e2e-csp-violations";
              const readViolations = () => {
                try {
                  return JSON.parse(sessionStorage.getItem(key) ?? "[]");
                } catch {
                  return [];
                }
              };
              document.addEventListener("securitypolicyviolation", (event) => {
                const violations = readViolations();
                violations.push({
                  directive: event.violatedDirective,
                  blockedURI: event.blockedURI,
                });
                sessionStorage.setItem(key, JSON.stringify(violations));
              });
            });
            const hydrationIssues = [];
            const browserErrors = [];
            const failedRequests = [];
            const pageApiResponses = [];
            const collectHydrationIssue = (text) => {
              browserErrors.push(text);
              if (/hydrat|attribute.*match|match.*attribute/i.test(text)) {
                hydrationIssues.push(text);
              }
            };
            page.on("console", (message) => {
              if (message.type() === "error") {
                collectHydrationIssue(message.text());
              }
            });
            page.on("pageerror", (error) =>
              collectHydrationIssue(error.message),
            );
            page.on("requestfailed", (request) => {
              failedRequests.push({
                url: request.url(),
                error: request.failure()?.errorText,
              });
            });
            page.on("response", (response) => {
              if (/\/api\/admin\/pages(?:\/|$)/u.test(response.url())) {
                pageApiResponses.push({
                  url: response.url(),
                  status: response.status(),
                });
              }
            });

            const homeResponse = await page.goto(origin, {
              waitUntil: "domcontentloaded",
            });
            assert.equal(homeResponse?.status(), 200);
            const homeHeaders = homeResponse?.headers() ?? {};
            assert.equal(
              Boolean(homeHeaders["content-security-policy"]),
              process.env.CSP_REPORT_ONLY !== "1",
              "The public page should have either enforced CSP or Report-Only, never both.",
            );
            assert.equal(
              Boolean(homeHeaders["content-security-policy-report-only"]),
              process.env.CSP_REPORT_ONLY === "1",
            );
            assert.equal(
              homeHeaders["strict-transport-security"],
              "max-age=31536000; includeSubDomains",
            );
            assert.equal(homeHeaders["x-content-type-options"], "nosniff");
            assert.equal(
              homeHeaders["referrer-policy"],
              "strict-origin-when-cross-origin",
            );
            assert.match(
              homeHeaders["permissions-policy"] ?? "",
              /camera=\(\).*microphone=\(\).*geolocation=\(\)/u,
            );
            const publicPolicy =
              homeHeaders[
                process.env.CSP_REPORT_ONLY === "1"
                  ? "content-security-policy-report-only"
                  : "content-security-policy"
              ] ?? "";
            assert.match(publicPolicy, /nonce-/u);
            assert.match(publicPolicy, /connect\.facebook\.net/u);
            assert.match(publicPolicy, /www\.facebook\.com/u);
            await page
              .waitForFunction(
                () => document.title === "Disposable default title",
                { timeout: 5_000 },
              )
              .catch(async () => {
                const state = await page.evaluate(() => ({
                  title: document.title,
                  description: document
                    .querySelector('meta[name="description"]')
                    ?.getAttribute("content"),
                  bodyText: document.body.innerText.slice(0, 500),
                }));
                throw new Error(
                  `Expected SEO defaults were not rendered: ${JSON.stringify(state)}`,
                );
              });
            const homeMetadata = await page.evaluate(() => ({
              canonical: document.querySelector('link[rel="canonical"]')?.href,
              alternates: Array.from(
                document.querySelectorAll('link[rel="alternate"]'),
              ).map((link) => link.getAttribute("hreflang")),
              ogImage: document
                .querySelector('meta[property="og:image"]')
                ?.getAttribute("content"),
              twitterCard: document
                .querySelector('meta[name="twitter:card"]')
                ?.getAttribute("content"),
              jsonLd: document.querySelectorAll(
                'script[type="application/ld+json"]',
              ).length,
            }));
            assert.ok(homeMetadata.canonical);
            assert.deepEqual(
              new Set(homeMetadata.alternates),
              new Set(["ar", "en", "x-default"]),
            );
            assert.match(homeMetadata.ogImage ?? "", /\/brand\/og\/ar\.png$/u);
            assert.equal(homeMetadata.twitterCard, "summary_large_image");
            assert.equal(homeMetadata.jsonLd, 1);
            const arabicAccessibility = await page.evaluate(() => ({
              lang: document.documentElement.lang,
              dir: document.documentElement.dir,
              imagesWithoutAlt: Array.from(document.images)
                .filter((image) => !image.hasAttribute("alt"))
                .map((image) => image.currentSrc),
            }));
            assert.equal(arabicAccessibility.lang, "ar");
            assert.equal(arabicAccessibility.dir, "rtl");
            assert.deepEqual(arabicAccessibility.imagesWithoutAlt, []);
            await page.keyboard.press("Tab");
            const focusIndicator = await page.evaluate(() => {
              const style = getComputedStyle(document.activeElement);
              return {
                outlineStyle: style.outlineStyle,
                outlineWidth: style.outlineWidth,
              };
            });
            assert.notEqual(focusIndicator.outlineStyle, "none");
            assert.ok(parseFloat(focusIndicator.outlineWidth) > 0);
            await page.goto(`${origin}/en`, { waitUntil: "domcontentloaded" });
            const englishAccessibility = await page.evaluate(() => ({
              lang: document.documentElement.lang,
              dir: document.documentElement.dir,
              imagesWithoutAlt: Array.from(document.images).filter(
                (image) => !image.hasAttribute("alt"),
              ).length,
            }));
            assert.equal(englishAccessibility.lang, "en");
            assert.equal(englishAccessibility.dir, "ltr");
            assert.equal(englishAccessibility.imagesWithoutAlt, 0);
            await page.goto(origin, { waitUntil: "domcontentloaded" });
            assert.equal(
              await page
                .locator('meta[name="description"]')
                .getAttribute("content"),
              "Disposable default description",
              "Empty page SEO overrides should use the Settings defaults.",
            );
            const adminNavigationButton = page.locator(
              '[data-testid="admin-e2e-pages-navigation"]',
            );
            await adminNavigationButton.waitFor({ state: "attached" });
            await page
              .waitForFunction(
                () => {
                  const button = document.querySelector(
                    '[data-testid="admin-e2e-pages-navigation"]',
                  );
                  return (
                    button &&
                    Object.keys(button).some((key) =>
                      key.startsWith("__reactProps$"),
                    )
                  );
                },
                { timeout: 5_000 },
              )
              .catch(async () => {
                const cspViolations = await page.evaluate(() =>
                  sessionStorage.getItem("bytex-e2e-csp-violations"),
                );
                throw new Error(
                  `Public page did not hydrate. Browser errors: ${JSON.stringify(browserErrors)}; CSP violations: ${cspViolations}`,
                );
              });
            await page.evaluate(() => {
              window.__bytexDocumentMarker = "same-document";
              sessionStorage.setItem("bytex-e2e-transition-count", "0");
              Object.defineProperty(document, "startViewTransition", {
                configurable: true,
                value: (callback) => {
                  const count =
                    Number(
                      sessionStorage.getItem("bytex-e2e-transition-count") ??
                        "0",
                    ) + 1;
                  sessionStorage.setItem(
                    "bytex-e2e-transition-count",
                    String(count),
                  );
                  const updateCallbackDone = Promise.resolve().then(callback);
                  return {
                    finished: updateCallbackDone,
                    updateCallbackDone,
                  };
                },
              });
            });
            const adminNavigation = page.waitForURL(
              (url) => url.pathname === "/admin/pages",
              { timeout: 30_000 },
            );
            await adminNavigationButton.evaluate((element) => element.click());
            await adminNavigation;
            assert.equal(
              await page.evaluate(() => window.__bytexDocumentMarker),
              "same-document",
              "The homepage-to-admin route should use client-side navigation.",
            );
            assert.equal(
              await page.evaluate(() =>
                sessionStorage.getItem("bytex-e2e-transition-count"),
              ),
              "0",
              "Admin links must not start a public view transition.",
            );

            async function openHomeEditor(id, title, locale) {
              const row = page
                .locator("tbody tr")
                .filter({ hasText: "home" })
                .first();
              await row
                .locator("td")
                .nth(locale === "ar" ? 1 : 2)
                .getByRole("button", { name: "تحرير" })
                .click();
              await page.waitForURL(
                (url) => url.pathname === `/admin/pages/${id}`,
                { timeout: 30_000 },
              );
              const titleInput = page
                .locator(".admin-editor-fields label.admin-field")
                .filter({ hasText: "عنوان الصفحة" })
                .locator("input")
                .first();
              await titleInput
                .waitFor({ state: "visible", timeout: 5_000 })
                .catch(async () => {
                  const state = await page.evaluate(() => ({
                    title: document.title,
                    bodyText: document.body.innerText.slice(0, 1200),
                  }));
                  const recentErrors = serverOutput
                    .split("\n")
                    .filter((line) => /error|exception|failed/iu.test(line))
                    .slice(-8);
                  throw new Error(
                    `Editor did not load at ${page.url()}: ${JSON.stringify(state)}; browser errors: ${JSON.stringify(browserErrors)}; failed requests: ${JSON.stringify(failedRequests.slice(-8))}; page API responses: ${JSON.stringify(pageApiResponses.slice(-8))}; server errors: ${safeOutput(recentErrors.join("\n"))}`,
                  );
                });
              assert.equal(await titleInput.inputValue(), title);
            }

            await openHomeEditor(homeArabic.id, homeArabic.title, "ar");
            await page.getByRole("link", { name: "الصفحات" }).click();
            await page.waitForURL((url) => url.pathname === "/admin/pages");
            await openHomeEditor(homeEnglish.id, homeEnglish.title, "en");

            await page.goto(origin, { waitUntil: "domcontentloaded" });
            assert.equal(
              await page.evaluate(() =>
                sessionStorage.getItem("bytex-e2e-transition-count"),
              ),
              "0",
              "Public click listeners must not survive navigation into admin.",
            );
            assert.deepEqual(
              hydrationIssues,
              [],
              `Clean Chromium reported a hydration mismatch: ${hydrationIssues.join(" | ")}`,
            );
            const cspViolations = await page.evaluate(() =>
              JSON.parse(
                sessionStorage.getItem("bytex-e2e-csp-violations") ?? "[]",
              ),
            );
            assert.deepEqual(
              cspViolations,
              [],
              `Public or admin navigation violated CSP: ${JSON.stringify(cspViolations)}`,
            );
            await page.emulateMedia({ reducedMotion: "reduce" });
            await page.goto(origin, { waitUntil: "domcontentloaded" });
            await page.reload({ waitUntil: "domcontentloaded" });
            const reducedMotion = await page.evaluate(() => ({
              preferred: matchMedia("(prefers-reduced-motion: reduce)").matches,
              badgeDuration: getComputedStyle(
                document.querySelector(".badge-spin"),
              ).animationDuration,
            }));
            assert.equal(reducedMotion.preferred, true);
            assert.ok(
              Number.parseFloat(reducedMotion.badgeDuration) <= 0.00001,
              `Reduced-motion animation should be near zero, got ${reducedMotion.badgeDuration}.`,
            );
            await context.close();
          } finally {
            await browser.close();
          }
        },
      );

      await t.test(
        "profit calculator captures mobile leads, analytics, and admin updates",
        async () => {
          for (const [pathName, expectedTitle] of [
            ["/profit", "تبيع هواية"],
            ["/en/profit", "You sell a lot"],
          ]) {
            const response = await testFetch(`${origin}${pathName}`);
            assert.equal(response.status, 200);
            assert.ok((await response.text()).includes(expectedTitle));
          }

          const browser = await chromium.launch({
            executablePath: "/repl/tools/bin/chromium",
            headless: true,
            args: [
              "--no-sandbox",
              "--disable-extensions",
              "--disable-dev-shm-usage",
              "--disable-gpu",
              "--no-zygote",
              "--renderer-process-limit=2",
            ],
          });
          let originalSettings;
          try {
            const currentSettings = await ownerApi("/api/admin/settings");
            assert.equal(currentSettings.response.status, 200);
            originalSettings = currentSettings.data.settings;
            const testPixelSettings = await ownerApi("/api/admin/settings", {
              method: "PUT",
              body: { ...originalSettings, metaPixelId: "1234567890" },
            });
            assert.equal(testPixelSettings.response.status, 200);
            const context = await browser.newContext({
              ignoreHTTPSErrors: true,
              userAgent:
                "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
              viewport: { width: 375, height: 812 },
            });
            await context.addCookies([
              {
                name: "bytex_marketing_consent",
                value: "accepted",
                url: origin,
                secure: true,
                sameSite: "Lax",
              },
              {
                name: "_fbp",
                value: "fb.1.1720000000000.test-browser",
                url: origin,
                secure: true,
                sameSite: "Lax",
              },
            ]);
            const page = await context.newPage();
            await page.route(
              "https://connect.facebook.net/**",
              async (route) => {
                await route.fulfill({ status: 200, body: "" });
              },
            );
            let submittedLeadPayload;
            page.on("request", (request) => {
              if (
                request.url().endsWith("/api/seller-leads") &&
                request.method() === "POST"
              ) {
                submittedLeadPayload = JSON.parse(request.postData() ?? "{}");
              }
            });
            const response = await page.goto(
              `${origin}/profit?utm_source=mobile-e2e&utm_campaign=profit-launch&utm_content=ad-01&fbclid=IwAR-test-click-123`,
              { waitUntil: "domcontentloaded" },
            );
            assert.equal(response?.status(), 200);
            await page.getByRole("heading", { level: 1 }).waitFor();
            assert.equal(
              await page.getByRole("heading", { level: 1 }).innerText(),
              "تبيع هواية… بس تعرف شكد تربح فعلاً؟",
            );
            assert.ok(
              await page
                .getByText("خسارتك من الراجع هالشهر")
                .first()
                .isVisible(),
            );
            assert.equal(
              await page.locator("a.fixed.bottom-5.start-5").isVisible(),
              false,
              "The floating chat bubble must not cover calculator controls on mobile.",
            );
            const pageWidths = await page.evaluate(() => ({
              viewport: document.documentElement.clientWidth,
              content: document.documentElement.scrollWidth,
            }));
            assert.ok(
              pageWidths.content <= pageWidths.viewport,
              `The 375px calculator layout overflows horizontally: ${JSON.stringify(pageWidths)}`,
            );

            await page.waitForLoadState("networkidle");
            assert.match(
              await page.evaluate(() =>
                document.cookie.match(/(?:^|;\s*)_fbc=([^;]+)/u)?.[1] ?? "",
              ),
              /^fb\.1\.\d{13}\.IwAR-test-click-123$/u,
            );
            await page.waitForTimeout(2_600);
            await page.locator("#lead-name").fill("Disposable Profit Seller");
            await page.locator("#lead-phone").fill("07721234567");
            await page.locator("#lead-page").fill("Test Boutique");
            await page
              .locator("#lead-orders-range")
              .selectOption("100_300");
            await page.locator("#lead-main-pain").selectOption("returns");
            await page.locator("#lead-contact-consent").check();
            await page.getByRole("button", { name: "اطلب تواصل سريع" }).click();
            await page
              .getByText(
                "وصلنا طلبك. راح نتواصل وياك خلال ساعتين بأوقات الدوام.",
              )
              .waitFor({ timeout: 15_000 });

            let leadRow;
            for (let attempt = 0; attempt < 20; attempt += 1) {
              const result = await databasePool.query(
                `SELECT id, phone, page, orders_range, main_pain,
                        calculator_snapshot, utm_source, utm_campaign,
                        utm_content
                   FROM seller_leads
                  WHERE name = $1`,
                ["Disposable Profit Seller"],
              );
              leadRow = result.rows[0];
              if (leadRow) break;
              await new Promise((resolve) => setTimeout(resolve, 250));
            }
            assert.ok(leadRow, "The calculator lead should be stored.");
            assert.equal(leadRow.phone, "+9647721234567");
            assert.equal(leadRow.page, "Test Boutique");
            assert.equal(leadRow.orders_range, "100_300");
            assert.equal(leadRow.main_pain, "returns");
            assert.equal(leadRow.utm_source, "mobile-e2e");
            assert.equal(leadRow.utm_campaign, "profit-launch");
            assert.equal(leadRow.utm_content, "ad-01");
            assert.equal(
              submittedLeadPayload?.fbp,
              "fb.1.1720000000000.test-browser",
            );
            assert.match(
              submittedLeadPayload?.fbc ?? "",
              /^fb\.1\.\d{13}\.IwAR-test-click-123$/u,
            );
            assert.equal(
              Number(leadRow.calculator_snapshot.results.netProfitIqd),
              2_105_000,
            );
            let calculatedEvent;
            for (let attempt = 0; attempt < 20; attempt += 1) {
              calculatedEvent = await databasePool.query(
                "SELECT type FROM events WHERE path = '/profit' AND type = 'profit_calculator_used' LIMIT 1",
              );
              if (calculatedEvent.rowCount) break;
              await new Promise((resolve) => setTimeout(resolve, 250));
            }
            assert.equal(
              calculatedEvent.rowCount,
              1,
              "The calculator event should be stored for a consented, non-bot visitor.",
            );

            const rateTestApi = apiClient(origin, new CookieJar());
            for (let requestNumber = 1; requestNumber <= 6; requestNumber += 1) {
              const submission = await rateTestApi("/api/seller-leads", {
                method: "POST",
                headers: {
                  "x-forwarded-for": "198.51.100.77",
                  "user-agent": "Seller lead rate-limit test",
                },
                body: {
                  locale: "ar",
                  name: `Disposable rate test ${requestNumber}`,
                  phone: "07721234567",
                  page: "Rate test",
                  ordersRange: "under_100",
                  mainPain: "order_tracking",
                  calculatorSnapshot: {
                    ordersSent: 200,
                    averagePriceIqd: 35_000,
                    averageCostIqd: 18_000,
                    deliveryPayer: "customer",
                    deliveryFeeIqd: 5_000,
                    returnRatePercent: 15,
                    returnFeeIqd: 5_000,
                    adSpend: 300,
                    adCurrency: "USD",
                    usdRate: 1_450,
                    otherCostsIqd: 200_000,
                  },
                  consent: true,
                  website: "",
                  formStartedAt: Date.now() - 5_000,
                },
              });
              assert.equal(
                submission.response.status,
                requestNumber <= 5 ? 201 : 429,
                `Seller lead submission ${requestNumber} should respect the five-per-minute limit.`,
              );
            }

            const adminList = await ownerApi("/api/admin/seller-leads");
            assert.equal(adminList.response.status, 200);
            assert.ok(
              adminList.data.leads.some(
                (lead) => lead.id === leadRow.id,
              ),
            );
            const csvResponse = await testFetch(
              `${origin}/api/admin/seller-leads/export`,
              {
                headers: new Headers({
                  origin,
                  cookie: ownerJar.header(),
                }),
              },
            );
            assert.equal(csvResponse.status, 200);
            assert.ok(
              (await csvResponse.text()).includes("Disposable Profit Seller"),
            );

            await context.addCookies(
              [...ownerJar.values].map(([name, value]) => ({
                name,
                value,
                url: origin,
                secure: true,
                httpOnly: true,
                sameSite: "Lax",
              })),
            );
            await page.goto(`${origin}/admin/leads?view=seller`, {
              waitUntil: "domcontentloaded",
            });
            await page
              .getByRole("heading", { name: "طلبات حاسبة الربح" })
              .waitFor();
            const leadCard = page
              .locator(".admin-lead-card")
              .filter({ hasText: "Disposable Profit Seller" });
            await leadCard.locator("select").selectOption("contacted");
            await leadCard.locator("textarea").fill("Disposable E2E follow-up.");
            await leadCard
              .getByRole("button", { name: "حفظ التحديث" })
              .click();
            await page
              .getByRole("status")
              .filter({ hasText: `تم حفظ تحديث الطلب #${leadRow.id}.` })
              .waitFor();
            const saved = await databasePool.query(
              "SELECT status, notes FROM seller_leads WHERE id = $1",
              [leadRow.id],
            );
            assert.equal(saved.rows[0]?.status, "contacted");
            assert.equal(saved.rows[0]?.notes, "Disposable E2E follow-up.");

            const pagesResponse = await ownerApi("/api/admin/pages");
            assert.equal(pagesResponse.response.status, 200);
            const profitPage = pagesResponse.data.pages.find(
              (item) => item.slug === "profit",
            );
            const profitPageId = profitPage?.locales?.ar?.id;
            assert.ok(profitPageId, "The seeded Arabic calculator page exists.");
            const pageResponse = await ownerApi(
              `/api/admin/pages/${profitPageId}`,
            );
            assert.equal(pageResponse.response.status, 200);
            const editedPage = structuredClone(pageResponse.data.draft);
            const calculatorCopy = editedPage.sections.find(
              (section) =>
                section.type === "rich_text" &&
                section.content.profitCalculator,
            );
            assert.ok(calculatorCopy, "The calculator copy is editable in CMS.");
            calculatorCopy.content.title = "حاسبة أرباح منشورة من الإدارة";
            const draftResponse = await ownerApi(
              `/api/admin/pages/${profitPageId}`,
              { method: "PUT", body: editedPage },
            );
            assert.equal(draftResponse.response.status, 200);
            const publishResponse = await ownerApi(
              `/api/admin/pages/${profitPageId}/publish`,
              { method: "POST", body: { action: "publish" } },
            );
            assert.equal(publishResponse.response.status, 200);
            await page.goto(
              `${origin}/profit?published-e2e=${Date.now()}`,
              { waitUntil: "domcontentloaded" },
            );
            assert.equal(
              await page.getByRole("heading", { level: 1 }).innerText(),
              "حاسبة أرباح منشورة من الإدارة",
              "Publishing calculator copy in admin updates the public page.",
            );
            await context.close();
          } finally {
            if (originalSettings) {
              const restoredSettings = await ownerApi(
                "/api/admin/settings",
                {
                  method: "PUT",
                  body: {
                    ...originalSettings,
                    metaPixelId: originalSettings.metaPixelId ?? null,
                  },
                },
              );
              assert.equal(restoredSettings.response.status, 200);
            }
            await browser.close();
          }
        },
      );

      await t.test(
        "analytics tracks only public events and protects consent and lead data",
        async () => {
          const beforeResponse = await ownerApi("/api/admin/analytics?days=7");
          assert.equal(
            beforeResponse.response.status,
            200,
            `Analytics endpoint failed: ${JSON.stringify(beforeResponse.data)}`,
          );
          const before = beforeResponse.data.report;
          const anonymousApi = apiClient(origin, new CookieJar());
          const analyticsHeaders = {
            "user-agent":
              "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
            "x-forwarded-for": "198.51.100.42",
            referer: `${origin}/en`,
          };
          const trackEvents = [
            { eventName: "page_view", path: "/" },
            { eventName: "whatsapp_click", path: "/" },
            { eventName: "quote_calculator_used", path: "/en/contact" },
            { eventName: "cta_click", path: "/", sectionId: 99 },
            {
              eventName: "language_switch",
              path: "/en",
              locale: "en",
            },
          ];
          const eventIds = [];
          for (const event of trackEvents) {
            const eventId = randomUUID();
            eventIds.push(eventId);
            const result = await anonymousApi("/api/track", {
              method: "POST",
              headers: analyticsHeaders,
              body: {
                ...event,
                eventId,
                locale: event.locale ?? "ar",
                utmSource: "e2e",
              },
            });
            assert.equal(result.response.status, 204);
          }

          const badEvent = await anonymousApi("/api/track", {
            method: "POST",
            headers: analyticsHeaders,
            body: {
              eventName: "unknown_event",
              eventId: randomUUID(),
              path: "/",
            },
          });
          assert.equal(badEvent.response.status, 400);
          const missingSection = await anonymousApi("/api/track", {
            method: "POST",
            headers: analyticsHeaders,
            body: {
              eventName: "cta_click",
              eventId: randomUUID(),
              path: "/",
            },
          });
          assert.equal(missingSection.response.status, 400);
          const forgedLead = await anonymousApi("/api/track", {
            method: "POST",
            headers: analyticsHeaders,
            body: {
              eventName: "quote_submitted",
              eventId: randomUUID(),
              path: "/",
            },
          });
          assert.equal(forgedLead.response.status, 400);
          const forgedSellerLead = await anonymousApi("/api/track", {
            method: "POST",
            headers: analyticsHeaders,
            body: {
              eventName: "seller_lead_submitted",
              eventId: randomUUID(),
              path: "/profit",
              locale: "ar",
            },
          });
          assert.equal(forgedSellerLead.response.status, 400);

          for (const [userAgent, extraHeaders] of [
            ["Googlebot", {}],
            ["Mozilla/5.0", { purpose: "prefetch" }],
          ]) {
            const ignoredId = randomUUID();
            const ignored = await anonymousApi("/api/track", {
              method: "POST",
              headers: {
                ...analyticsHeaders,
                "user-agent": userAgent,
                ...extraHeaders,
              },
              body: {
                eventName: "page_view",
                eventId: ignoredId,
                path: "/",
                locale: "ar",
              },
            });
            assert.equal(ignored.response.status, 204);
            const ignoredRow = await databasePool.query(
              "SELECT id FROM events WHERE event_id = $1",
              [ignoredId],
            );
            assert.equal(ignoredRow.rowCount, 0);
          }

          const adminEventId = randomUUID();
          const adminEvent = await ownerApi("/api/track", {
            method: "POST",
            headers: analyticsHeaders,
            body: {
              eventName: "page_view",
              eventId: adminEventId,
              path: "/",
              locale: "ar",
            },
          });
          assert.equal(adminEvent.response.status, 204);
          const adminEventRow = await databasePool.query(
            "SELECT id FROM events WHERE event_id = $1",
            [adminEventId],
          );
          assert.equal(adminEventRow.rowCount, 0);

          const stored = await databasePool.query(
            "SELECT event_id, type, visitor_hash, session_id FROM events WHERE event_id = ANY($1::uuid[])",
            [eventIds],
          );
          assert.equal(stored.rowCount, trackEvents.length);
          for (const row of stored.rows) {
            assert.match(row.visitor_hash, /^[a-f0-9]{64}$/u);
            assert.equal(row.session_id, row.visitor_hash);
            assert.ok(!row.visitor_hash.includes("198.51.100.42"));
            assert.ok(!row.session_id.includes("iPhone"));
          }

          const planResult = await databasePool.query(
            "SELECT slug FROM plans WHERE visible = true ORDER BY id LIMIT 1",
          );
          const planSlug = planResult.rows[0]?.slug;
          assert.ok(planSlug);
          const submittedLead = await anonymousApi("/api/leads", {
            method: "POST",
            headers: {
              ...analyticsHeaders,
              referer: `${origin}/en/contact?utm_source=qa&utm_campaign=phase4`,
            },
            body: {
              locale: "en",
              name: "Disposable Analytics Lead",
              businessType: "Retail",
              phone: "٠٧٧٢١٢٣٤٥٦٧",
              productsCount: 3,
              currentChannel: "Instagram",
              planSlug,
              consent: true,
              addons: [],
              website: "",
              formStartedAt: Date.now() - 5_000,
              utmSource: "qa",
              utmMedium: "test",
              utmCampaign: "phase4",
            },
          });
          assert.equal(submittedLead.response.status, 201);
          assert.equal(submittedLead.data.ok, true);
          assert.ok(submittedLead.data.eventId);
          const leadRows = await databasePool.query(
            "SELECT id, phone, source_page, utm FROM leads WHERE name = $1",
            ["Disposable Analytics Lead"],
          );
          assert.equal(leadRows.rowCount, 1);
          analyticsLeadId = leadRows.rows[0].id;
          assert.equal(leadRows.rows[0].phone, "9647721234567");
          assert.equal(leadRows.rows[0].source_page, "/en/contact");
          assert.equal(leadRows.rows[0].utm.utm_campaign, "phase4");
          const leadEvent = await databasePool.query(
            "SELECT type FROM events WHERE event_id = $1",
            [submittedLead.data.eventId],
          );
          assert.equal(leadEvent.rows[0]?.type, "quote_submitted");

          const afterResponse = await ownerApi("/api/admin/analytics?days=7");
          assert.equal(afterResponse.response.status, 200);
          const after = afterResponse.data.report;
          assert.equal(after.totals.pageViews, before.totals.pageViews + 1);
          assert.equal(
            after.totals.whatsappClicks,
            before.totals.whatsappClicks + 1,
          );
          assert.equal(
            after.totals.calculatorUses,
            before.totals.calculatorUses + 1,
          );
          assert.equal(after.totals.ctaClicks, before.totals.ctaClicks + 1);
          assert.equal(
            after.totals.quoteSubmissions,
            before.totals.quoteSubmissions + 1,
          );

          const csvResponse = await testFetch(
            `${origin}/api/admin/leads/export`,
            {
              headers: new Headers({
                origin,
                cookie: ownerJar.header(),
              }),
            },
          );
          assert.equal(csvResponse.status, 200);
          assert.match(
            csvResponse.headers.get("content-type") ?? "",
            /text\/csv/u,
          );
          const csv = await csvResponse.text();
          assert.ok(csv.startsWith("\uFEFF"));
          assert.ok(csv.includes("Disposable Analytics Lead"));
          const noteUpdate = await ownerApi(
            `/api/admin/leads/${analyticsLeadId}`,
            {
              method: "PATCH",
              body: { notes: "Disposable privacy deletion marker" },
            },
          );
          assert.equal(noteUpdate.response.status, 200);
          const exportAudit = await databasePool.query(
            "SELECT id FROM audit_log WHERE action = 'export' AND entity = 'lead_csv'",
          );
          assert.ok(exportAudit.rowCount > 0);

          const browser = await chromium.launch({
            executablePath: "/repl/tools/bin/chromium",
            headless: true,
            args: [
              "--no-sandbox",
              "--disable-extensions",
              "--disable-dev-shm-usage",
              "--disable-gpu",
              "--no-zygote",
              "--renderer-process-limit=2",
            ],
          });
          try {
            async function savePixelId(pixelId) {
              const current = await ownerApi("/api/admin/settings");
              assert.equal(current.response.status, 200);
              const updated = await ownerApi("/api/admin/settings", {
                method: "PUT",
                body: { ...current.data.settings, metaPixelId: pixelId },
              });
              assert.equal(updated.response.status, 200);
            }

            await savePixelId(null);
            const noPixelContext = await browser.newContext({
              ignoreHTTPSErrors: true,
              viewport: { width: 390, height: 844 },
            });
            const noPixelPage = await noPixelContext.newPage();
            const noPixelRequests = [];
            await noPixelPage.route(
              "https://connect.facebook.net/**",
              async (route) => {
                noPixelRequests.push(route.request().url());
                await route.fulfill({ status: 200, body: "" });
              },
            );
            await noPixelPage.goto(origin, { waitUntil: "domcontentloaded" });
            await noPixelPage.waitForTimeout(500);
            assert.equal(
              await noPixelPage
                .locator('[aria-label="إعدادات ملفات الارتباط"]')
                .count(),
              0,
            );
            assert.equal(
              await noPixelPage.locator("#bytex-meta-pixel").count(),
              0,
            );
            assert.equal(noPixelRequests.length, 0);
            await noPixelContext.close();

            await savePixelId("1234567890");
            const rejectContext = await browser.newContext({
              ignoreHTTPSErrors: true,
              viewport: { width: 390, height: 844 },
            });
            const rejectPage = await rejectContext.newPage();
            const rejectedRequests = [];
            await rejectPage.route(
              "https://connect.facebook.net/**",
              async (route) => {
                rejectedRequests.push(route.request().url());
                await route.fulfill({ status: 200, body: "" });
              },
            );
            await rejectPage.goto(origin, { waitUntil: "domcontentloaded" });
            await rejectPage.getByRole("button", { name: "رفض" }).waitFor();
            await rejectPage.waitForFunction(
              () => document.querySelector("#bytex-meta-pixel") !== null,
            );
            assert.equal(rejectedRequests.length, 1);
            assert.equal(
              await rejectPage.locator("#bytex-meta-pixel").count(),
              1,
            );
            await rejectPage.getByRole("button", { name: "رفض" }).click();
            await rejectPage.waitForFunction(
              () => document.querySelector("#bytex-meta-pixel") === null,
            );
            assert.equal(
              await rejectPage.evaluate(() => typeof window.fbq),
              "undefined",
            );
            await rejectPage.reload({ waitUntil: "domcontentloaded" });
            await rejectPage
              .getByRole("button", { name: "رفض" })
              .waitFor({ state: "detached", timeout: 10_000 });
            assert.match(
              await rejectPage.evaluate(() => document.cookie),
              /bytex_marketing_consent=rejected/u,
            );
            assert.equal(
              await rejectPage.locator("#bytex-meta-pixel").count(),
              0,
            );
            assert.equal(rejectedRequests.length, 1);
            await rejectContext.close();

            const acceptContext = await browser.newContext({
              ignoreHTTPSErrors: true,
              viewport: { width: 390, height: 844 },
            });
            const acceptPage = await acceptContext.newPage();
            const pixelRequests = [];
            await acceptPage.route(
              "https://connect.facebook.net/**",
              async (route) => {
                pixelRequests.push(route.request().url());
                await route.fulfill({
                  status: 200,
                  contentType: "application/javascript",
                  body: "window.__bytexPixelStubLoaded = true;",
                });
              },
            );
            await acceptPage.route("https://www.facebook.com/**", (route) =>
              route.abort(),
            );
            const pixelRequest = acceptPage.waitForRequest(
              (request) =>
                request
                  .url()
                  .includes("connect.facebook.net/en_US/fbevents.js"),
              { timeout: 15_000 },
            );
            await acceptPage.goto(origin, { waitUntil: "domcontentloaded" });
            await acceptPage.getByRole("button", { name: "موافق" }).waitFor();
            await pixelRequest;
            await acceptPage.waitForFunction(
              () => document.querySelector("#bytex-meta-pixel") !== null,
            );
            assert.equal(pixelRequests.length, 1);
            assert.equal(
              await acceptPage.evaluate(() =>
                window.fbq?.queue?.some(
                  (entry) => entry[0] === "track" && entry[1] === "PageView",
                ),
              ),
              true,
              "Ignoring the notice should leave browser tracking enabled.",
            );
            assert.doesNotMatch(
              await acceptPage.evaluate(() => document.cookie),
              /bytex_marketing_consent=/u,
            );
            await acceptPage.getByRole("button", { name: "موافق" }).click();
            assert.match(
              await acceptPage.evaluate(() => document.cookie),
              /bytex_marketing_consent=accepted/u,
            );
            const adminNavigation = acceptPage.locator(
              '[data-testid="admin-e2e-pages-navigation"]',
            );
            await adminNavigation.evaluate((element) => element.click());
            await acceptPage.waitForURL(
              (url) => url.pathname.startsWith("/admin/"),
              {
                timeout: 30_000,
              },
            );
            await acceptPage.waitForTimeout(100);
            assert.equal(
              await acceptPage.locator("#bytex-meta-pixel").count(),
              0,
              "The public Pixel script should be removed after client navigation into admin.",
            );
            await acceptContext.close();
          } finally {
            await browser.close();
          }
        },
      );

      await t.test(
        "manual invite is single-use, expires, and editors stay restricted",
        async () => {
          const createdInvite = await ownerApi("/api/admin/invites", {
            method: "POST",
            body: { email: testEditorEmail },
          });
          assert.equal(createdInvite.response.status, 200);
          const inviteToken = new URL(
            createdInvite.data.invite.link,
            origin,
          ).hash.slice(1);
          assert.ok(inviteToken);
          const expiry = await databasePool.query(
            "SELECT created_at, expires_at FROM admin_invites WHERE id = $1",
            [createdInvite.data.invite.id],
          );
          const lifetime =
            new Date(expiry.rows[0].expires_at).getTime() -
            new Date(expiry.rows[0].created_at).getTime();
          assert.ok(Math.abs(lifetime - 48 * 60 * 60 * 1000) < 2_000);

          const editorJar = new CookieJar();
          const editorApi = apiClient(origin, editorJar);
          const editorSignup = await editorApi("/api/auth/sign-up/email", {
            method: "POST",
            headers: { "x-bytex-invite-token": inviteToken },
            body: {
              email: testEditorEmail,
              name: "Disposable Test Editor",
              password: editorPassword,
            },
          });
          assert.equal(editorSignup.response.status, 200);
          const editorBeforeTotp = await editorApi("/api/admin/pages");
          assert.equal(editorBeforeTotp.response.status, 403);
          assert.equal(editorBeforeTotp.data?.code, "two_factor_required");
          await enableTotp(editorApi, editorPassword);

          const usersAccess = await editorApi("/api/admin/users");
          const settingsAccess = await editorApi("/api/admin/settings");
          const analyticsAccess = await editorApi(
            "/api/admin/analytics?days=7",
          );
          const exportAccess = await editorApi("/api/admin/leads/export");
          const pageAccess = await editorApi("/api/admin/pages");
          assert.equal(usersAccess.response.status, 403);
          assert.equal(settingsAccess.response.status, 403);
          assert.equal(analyticsAccess.response.status, 200);
          assert.equal(exportAccess.response.status, 403);
          assert.equal(pageAccess.response.status, 200);
          const editorLeadDelete = await editorApi(
            `/api/admin/leads/${analyticsLeadId}`,
            { method: "DELETE" },
          );
          assert.equal(editorLeadDelete.response.status, 403);
          const ownerLeadDelete = await ownerApi(
            `/api/admin/leads/${analyticsLeadId}`,
            { method: "DELETE" },
          );
          assert.equal(ownerLeadDelete.response.status, 200);
          const deletedLead = await databasePool.query(
            "SELECT id FROM leads WHERE id = $1",
            [analyticsLeadId],
          );
          assert.equal(deletedLead.rowCount, 0);
          const retainedDeleteAudit = await databasePool.query(
            "SELECT action, diff FROM audit_log WHERE entity = 'lead' AND entity_id = $1",
            [String(analyticsLeadId)],
          );
          assert.equal(retainedDeleteAudit.rowCount, 1);
          assert.equal(retainedDeleteAudit.rows[0].action, "delete");
          assert.deepEqual(retainedDeleteAudit.rows[0].diff, {
            before: { recordExists: true },
            after: { recordExists: false, reason: "privacy_request" },
          });

          const replay = await apiClient(origin, new CookieJar())(
            "/api/auth/sign-up/email",
            {
              method: "POST",
              headers: { "x-bytex-invite-token": inviteToken },
              body: {
                email: testEditorEmail,
                name: "Invite Replay",
                password: `Test-${randomBytes(24).toString("base64url")}`,
              },
            },
          );
          assert.equal(replay.response.status, 404);

          const expiredInvite = await ownerApi("/api/admin/invites", {
            method: "POST",
            body: { email: expiredEditorEmail },
          });
          assert.equal(expiredInvite.response.status, 200);
          const expiredToken = new URL(
            expiredInvite.data.invite.link,
            origin,
          ).hash.slice(1);
          await databasePool.query(
            "UPDATE admin_invites SET expires_at = NOW() - INTERVAL '1 minute' WHERE id = $1",
            [expiredInvite.data.invite.id],
          );
          const expiredSignup = await apiClient(origin, new CookieJar())(
            "/api/auth/sign-up/email",
            {
              method: "POST",
              headers: { "x-bytex-invite-token": expiredToken },
              body: {
                email: expiredEditorEmail,
                name: "Expired Invite",
                password: `Test-${randomBytes(24).toString("base64url")}`,
              },
            },
          );
          assert.equal(expiredSignup.response.status, 404);

          const mediaResponse = await editorApi("/api/admin/media");
          assert.equal(mediaResponse.response.status, 200);
          assert.equal(mediaResponse.data?.r2Configured, false);
          assert.ok(
            mediaResponse.data?.assets.some(
              (asset) => asset.url === "/brand/3d/hero-phone.webp",
            ),
          );
          const uploadUnavailable = await editorApi("/api/admin/media", {
            method: "POST",
            body: {},
          });
          assert.equal(uploadUnavailable.response.status, 503);
          assert.equal(uploadUnavailable.data?.code, "r2_unavailable");
        },
      );

      await t.test(
        "page drafts publish only their locale and revisions restore",
        async () => {
          const ownerApi = apiClient(origin, ownerJar);
          const slug = "phase3-admin-e2e";
          const arabicCreated = await ownerApi("/api/admin/pages", {
            method: "POST",
            body: { slug, title: "Arabic baseline", locale: "ar" },
          });
          const englishCreated = await ownerApi("/api/admin/pages", {
            method: "POST",
            body: { slug, title: "English baseline", locale: "en" },
          });
          assert.equal(arabicCreated.response.status, 201);
          assert.equal(englishCreated.response.status, 201);
          const arabicId = arabicCreated.data.id;
          const englishId = englishCreated.data.id;
          const sectionPayload = (headline, subline) => ({
            id: null,
            type: "hero",
            sortOrder: 0,
            visible: true,
            deleted: false,
            content: makeHero(headline, subline),
          });

          const baselineArabic = {
            slug,
            title: "Arabic baseline",
            seoTitle: null,
            seoDescription: null,
            ogImageUrl: null,
            sections: [sectionPayload("Arabic before", "Arabic description")],
          };
          const baselineEnglish = {
            slug,
            title: "English baseline",
            seoTitle: null,
            seoDescription: null,
            ogImageUrl: null,
            sections: [
              sectionPayload("English remains", "English description"),
            ],
          };
          for (const [id, draft] of [
            [arabicId, baselineArabic],
            [englishId, baselineEnglish],
          ]) {
            const saved = await ownerApi(`/api/admin/pages/${id}`, {
              method: "PUT",
              body: draft,
            });
            assert.equal(saved.response.status, 200);
            const published = await ownerApi(`/api/admin/pages/${id}/publish`, {
              method: "POST",
              body: { action: "publish" },
            });
            assert.equal(published.response.status, 200);
          }

          const arabicLive = await queryPageSection(databasePool, slug, "ar");
          const englishLive = await queryPageSection(databasePool, slug, "en");
          assert.equal(arabicLive?.headline, "Arabic before");
          assert.equal(englishLive?.headline, "English remains");

          const arabicPage = await ownerApi(`/api/admin/pages/${arabicId}`);
          const changedArabic = structuredClone(arabicPage.data.draft);
          changedArabic.sections[0].content.headline = "Arabic published later";
          const savedArabic = await ownerApi(`/api/admin/pages/${arabicId}`, {
            method: "PUT",
            body: changedArabic,
          });
          assert.equal(savedArabic.response.status, 200);
          assert.equal(
            (await queryPageSection(databasePool, slug, "ar"))?.headline,
            "Arabic before",
            "Saving a draft must not touch live content.",
          );
          assert.equal(
            (await queryPageSection(databasePool, slug, "en"))?.headline,
            "English remains",
            "Draft changes must not affect the other locale.",
          );

          const publishedArabic = await ownerApi(
            `/api/admin/pages/${arabicId}/publish`,
            { method: "POST", body: { action: "publish" } },
          );
          assert.equal(publishedArabic.response.status, 200);
          const changedLive = await queryPageSection(databasePool, slug, "ar");
          const untouchedEnglish = await queryPageSection(
            databasePool,
            slug,
            "en",
          );
          assert.equal(changedLive?.headline, "Arabic published later");
          assert.equal(untouchedEnglish?.headline, "English remains");

          const revisionsResponse = await ownerApi(
            `/api/admin/sections/${changedLive.section_id}/revisions`,
          );
          assert.equal(revisionsResponse.response.status, 200);
          const revision = revisionsResponse.data.revisions.find(
            (item) => item.snapshot?.content?.headline === "Arabic before",
          );
          assert.ok(
            revision,
            "The prior section state should be retained as a revision.",
          );

          const restoredDraft = await ownerApi(
            `/api/admin/sections/${changedLive.section_id}/restore`,
            {
              method: "POST",
              body: { revisionId: revision.id },
            },
          );
          assert.equal(restoredDraft.response.status, 200);
          assert.equal(
            (await queryPageSection(databasePool, slug, "ar"))?.headline,
            "Arabic published later",
            "Restoring a revision should update the draft, not live content.",
          );
          const publishRestored = await ownerApi(
            `/api/admin/pages/${arabicId}/publish`,
            { method: "POST", body: { action: "publish" } },
          );
          assert.equal(publishRestored.response.status, 200);
          assert.equal(
            (await queryPageSection(databasePool, slug, "ar"))?.headline,
            "Arabic before",
          );
          assert.equal(
            (await queryPageSection(databasePool, slug, "en"))?.headline,
            "English remains",
          );
        },
      );

      await t.test(
        "editing and publishing a legal page changes public database content",
        async () => {
          const pageResult = await databasePool.query(
            "SELECT id FROM pages WHERE slug = 'privacy' AND locale = 'ar'",
          );
          assert.equal(pageResult.rowCount, 1);
          const pageId = pageResult.rows[0].id;
          const current = await ownerApi(`/api/admin/pages/${pageId}`);
          assert.equal(current.response.status, 200);
          const draft = structuredClone(current.data.draft);
          const legalSection = draft.sections.find(
            (section) => section.type === "rich_text",
          );
          assert.ok(
            legalSection,
            "The privacy page should have a rich-text section.",
          );
          const marker = `Owner-approved privacy copy ${randomUUID()}`;
          legalSection.content.title = "سياسة خصوصية محدّثة";
          legalSection.content.body = `النص الذي حرّره المالك.\n\n${marker}`;

          const saved = await ownerApi(`/api/admin/pages/${pageId}`, {
            method: "PUT",
            body: draft,
          });
          assert.equal(saved.response.status, 200);
          const beforePublish = await testFetch(`${origin}/privacy`);
          assert.equal(beforePublish.status, 200);
          assert.doesNotMatch(await beforePublish.text(), new RegExp(marker));

          const published = await ownerApi(
            `/api/admin/pages/${pageId}/publish`,
            { method: "POST", body: { action: "publish" } },
          );
          assert.equal(published.response.status, 200);
          const publicPage = await testFetch(`${origin}/privacy`);
          assert.equal(publicPage.status, 200);
          const publicHtml = await publicPage.text();
          assert.ok(publicHtml.includes(marker));
          assert.ok(publicHtml.includes("سياسة خصوصية محدّثة"));
          const latestLegalSectionUpdate = await databasePool.query(
            `SELECT MAX(updated_at) AS updated_at
             FROM sections
             WHERE page_id = $1 AND deleted_at IS NULL`,
            [pageId],
          );
          const publishedUpdatedDate = new Intl.DateTimeFormat(
            "ar-IQ-u-nu-latn",
            {
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            },
          ).format(latestLegalSectionUpdate.rows[0].updated_at);
          assert.ok(publicHtml.includes(publishedUpdatedDate));
          assert.doesNotMatch(publicHtml, /مسودة قابلة للتحرير/u);
        },
      );

      await t.test(
        "lead retention removes inactive personal data with its audit notes",
        async () => {
          const expiredMarker = `expired-note-${randomUUID()}`;
          const expiredLead = await databasePool.query(
            `INSERT INTO leads (created_at, name, business_type, phone)
             VALUES (now() - interval '25 months', 'Expired Test Lead', 'Retail', '964770000001')
             RETURNING id`,
          );
          const expiredLeadId = String(expiredLead.rows[0].id);
          await databasePool.query(
            `INSERT INTO audit_log (created_at, action, entity, entity_id, diff)
             VALUES (
               now() - interval '25 months',
               'update',
               'lead',
               $1,
               $2::jsonb
             )`,
            [
              expiredLeadId,
              JSON.stringify({ after: { notes: expiredMarker } }),
            ],
          );

          const activeLead = await databasePool.query(
            `INSERT INTO leads (created_at, name, business_type, phone)
             VALUES (now() - interval '25 months', 'Recently Updated Test Lead', 'Retail', '964770000002')
             RETURNING id`,
          );
          const activeLeadId = String(activeLead.rows[0].id);
          await databasePool.query(
            `INSERT INTO audit_log (action, entity, entity_id, diff)
             VALUES ('update', 'lead', $1, $2::jsonb)`,
            [
              activeLeadId,
              JSON.stringify({ after: { notes: "Recent activity" } }),
            ],
          );

          const expiredSellerLead = await databasePool.query(
            `INSERT INTO seller_leads (
               created_at, name, phone, page, orders_range, main_pain,
               calculator_snapshot
             )
             VALUES (
               now() - interval '25 months',
               'Expired Calculator Lead',
               '+964770000003',
               'Test page',
               'under_100',
               'returns',
               '{}'::jsonb
             )
             RETURNING id`,
          );
          const expiredSellerLeadId = String(expiredSellerLead.rows[0].id);
          await databasePool.query(
            `INSERT INTO audit_log (created_at, action, entity, entity_id, diff)
             VALUES (
               now() - interval '25 months',
               'update',
               'seller_lead',
               $1,
               $2::jsonb
             )`,
            [
              expiredSellerLeadId,
              JSON.stringify({ after: { notes: expiredMarker } }),
            ],
          );

          const activeSellerLead = await databasePool.query(
            `INSERT INTO seller_leads (
               created_at, name, phone, page, orders_range, main_pain,
               calculator_snapshot
             )
             VALUES (
               now() - interval '25 months',
               'Recently Updated Calculator Lead',
               '+964770000004',
               'Test page',
               'under_100',
               'returns',
               '{}'::jsonb
             )
             RETURNING id`,
          );
          const activeSellerLeadId = String(activeSellerLead.rows[0].id);
          await databasePool.query(
            `INSERT INTO audit_log (action, entity, entity_id, diff)
             VALUES ('update', 'seller_lead', $1, $2::jsonb)`,
            [
              activeSellerLeadId,
              JSON.stringify({ after: { notes: "Recent activity" } }),
            ],
          );

          await databasePool.query(
            "DELETE FROM maintenance_runs WHERE job_name = 'daily_analytics_and_retention'",
          );
          await runCommand("npm", ["run", "analytics:aggregate"], isolatedEnv);

          const expiredRows = await databasePool.query(
            "SELECT id FROM leads WHERE id = $1",
            [expiredLead.rows[0].id],
          );
          assert.equal(expiredRows.rowCount, 0);
          const expiredAudit = await databasePool.query(
            "SELECT diff FROM audit_log WHERE entity = 'lead' AND entity_id = $1",
            [expiredLeadId],
          );
          assert.equal(expiredAudit.rowCount, 0);
          assert.equal(
            JSON.stringify(expiredAudit.rows).includes(expiredMarker),
            false,
          );

          const activeRows = await databasePool.query(
            "SELECT id FROM leads WHERE id = $1",
            [activeLead.rows[0].id],
          );
          assert.equal(
            activeRows.rowCount,
            1,
            "Recent lead activity should extend the retention window.",
          );
          const activeAudit = await databasePool.query(
            "SELECT id FROM audit_log WHERE entity = 'lead' AND entity_id = $1",
            [activeLeadId],
          );
          assert.equal(activeAudit.rowCount, 1);

          const expiredSellerRows = await databasePool.query(
            "SELECT id FROM seller_leads WHERE id = $1",
            [expiredSellerLead.rows[0].id],
          );
          assert.equal(expiredSellerRows.rowCount, 0);
          const expiredSellerAudit = await databasePool.query(
            "SELECT diff FROM audit_log WHERE entity = 'seller_lead' AND entity_id = $1",
            [expiredSellerLeadId],
          );
          assert.equal(expiredSellerAudit.rowCount, 0);
          assert.equal(
            JSON.stringify(expiredSellerAudit.rows).includes(expiredMarker),
            false,
          );

          const activeSellerRows = await databasePool.query(
            "SELECT id FROM seller_leads WHERE id = $1",
            [activeSellerLead.rows[0].id],
          );
          assert.equal(
            activeSellerRows.rowCount,
            1,
            "Recent calculator-lead activity should extend the retention window.",
          );
          const activeSellerAudit = await databasePool.query(
            "SELECT id FROM audit_log WHERE entity = 'seller_lead' AND entity_id = $1",
            [activeSellerLeadId],
          );
          assert.equal(activeSellerAudit.rowCount, 1);
        },
      );

      await t.test(
        "initial seed renders both home locales and preserves published calculator copy",
        async () => {
          const arabicHome = await testFetch(`${origin}/`);
          assert.equal(arabicHome.status, 200);
          assert.ok((await arabicHome.text()).includes("متجرك"));

          const englishHome = await testFetch(`${origin}/en`);
          assert.equal(englishHome.status, 200);
          const englishHtml = await englishHome.text();
          assert.ok(englishHtml.includes("Your"));
          assert.ok(englishHtml.includes("store"));

          const arabicProfit = await testFetch(`${origin}/profit`);
          assert.equal(arabicProfit.status, 200);
          assert.ok((await arabicProfit.text()).includes("حاسبة الربح"));
          const englishProfit = await testFetch(`${origin}/en/profit`);
          assert.equal(englishProfit.status, 200);
          assert.ok((await englishProfit.text()).includes("PROFIT CHECK"));

          const seededCopy = await databasePool.query(
            `SELECT section.content->>'title' AS title
               FROM sections AS section
               JOIN pages AS page ON page.id = section.page_id
              WHERE page.slug = 'profit'
                AND page.locale::text = 'ar'
                AND section.type = 'rich_text'
                AND section.content ? 'profitCalculator'
                AND section.deleted_at IS NULL
              ORDER BY section.sort_order, section.id
              LIMIT 1`,
          );
          assert.equal(
            seededCopy.rows[0]?.title,
            "حاسبة أرباح منشورة من الإدارة",
            "The initial seed must preserve calculator copy published by an admin.",
          );
          await databasePool.query(
            `UPDATE sections
              SET content = jsonb_set(content, '{title}', to_jsonb($1::text))
             WHERE seed_key = 'profit:calculator'`,
            ["Admin edited calculator title"],
          );
          await runCommand("npm", ["run", "db:seed:profit-page"], isolatedEnv);
          await runCommand("npm", ["run", "db:seed:profit-page"], isolatedEnv);
          const retainedCopy = await databasePool.query(
            `SELECT section.content->>'title' AS title
               FROM sections AS section
               JOIN pages AS page ON page.id = section.page_id
              WHERE page.slug = 'profit'
                AND page.locale::text = 'ar'
                AND section.type = 'rich_text'
                AND section.content ? 'profitCalculator'
                AND section.deleted_at IS NULL
              ORDER BY section.sort_order, section.id
              LIMIT 1`,
          );
          assert.equal(
            retainedCopy.rows[0]?.title,
            "Admin edited calculator title",
            "The repeatable page seed must not overwrite admin-edited copy.",
          );
        },
      );
    } finally {
      await stopChild(testServer);
      let cleanupError;
      try {
        await databasePool?.end();
      } catch (error) {
        cleanupError = error;
      }
      try {
        await basePool.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
      } catch (error) {
        cleanupError ??= error;
      }
      try {
        await basePool.end();
      } catch (error) {
        cleanupError ??= error;
      }
      if (distCreated)
        await rm(path.join(root, distDir), { recursive: true, force: true });
      if (originalNextEnv) await writeFile(nextEnvFile, originalNextEnv);
      if (originalTsconfig) await writeFile(tsconfigFile, originalTsconfig);
      if (cleanupError) throw cleanupError;
    }
  },
);
