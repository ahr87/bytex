import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";

function runRegister(overrides = {}) {
  return new Promise((resolve, reject) => {
    const script = `
      import { register } from "./src/instrumentation.ts";
      try {
        register();
      } catch (error) {
        console.error(error.message);
        process.exitCode = 2;
      }
    `;
    const child = spawn(
      process.execPath,
      ["--import", "tsx", "--input-type=module", "--eval", script],
      {
        cwd: process.cwd(),
        env: {
          PATH: process.env.PATH ?? "/usr/bin",
          NODE_ENV: "production",
          NEXT_RUNTIME: "nodejs",
          NEXT_PHASE: "phase-production-server",
          ...overrides,
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk;
    });
    child.stderr.on("data", (chunk) => {
      output += chunk;
    });
    child.once("error", reject);
    child.once("close", (status) => resolve({ status, output }));
  });
}

test("startup fails clearly when required server settings are missing", async () => {
  const result = await runRegister();
  assert.equal(result.status, 2);
  assert.match(
    result.output,
    /Missing required server environment variables: DATABASE_URL, SESSION_SECRET/u,
  );
  assert.doesNotMatch(result.output, /postgres(?:ql)?:\/\//iu);
});

test("complete configuration starts without optional-service warnings", async () => {
  const result = await runRegister({
    DATABASE_URL: "postgresql://ci.invalid/bytex",
    SESSION_SECRET: "ci-only-dummy-session-secret",
    SMTP_HOST: "smtp.invalid",
    SMTP_PORT: "465",
    SMTP_USER: "ci-user",
    SMTP_PASS: "ci-only-dummy-mail-password",
    SMTP_FROM: "ci@example.invalid",
    R2_ACCOUNT_ID: "ci-account",
    R2_ACCESS_KEY_ID: "ci-access",
    R2_SECRET_ACCESS_KEY: "ci-only-dummy-storage-secret",
    R2_BUCKET: "ci-bucket",
    R2_PUBLIC_URL: "https://storage.example.invalid",
    META_PIXEL_ACCESS_TOKEN: "ci-only-dummy-meta-token",
  });
  assert.equal(result.status, 0, result.output);
  assert.doesNotMatch(result.output, /not fully configured|not configured/u);
  assert.doesNotMatch(result.output, /ci-only-dummy/u);
});

test("build phase skips runtime-only checks", async () => {
  const result = await runRegister({
    NEXT_PHASE: "phase-production-build",
  });
  assert.equal(result.status, 0, result.output);
});
