import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(process.env.NEXT_DIST_DIR ?? ".next", "static");
const textExtensions = new Set([".js", ".css", ".json", ".map", ".txt"]);
const sensitiveNamePattern =
  /\b(?:DATABASE_URL|SESSION_SECRET|ADMIN_SETUP_TOKEN|OWNER_EMAIL|SMTP_PASS|SMTP_USER|R2_ACCESS_KEY_ID|R2_SECRET_ACCESS_KEY|META_PIXEL_ACCESS_TOKEN)\b/u;
const credentialPatterns = [
  /\bpostgres(?:ql)?:\/\/[^\s"'`]+/iu,
  /\bAKIA[A-Z0-9]{16}\b/u,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/u,
];

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(filePath)));
    else if (entry.isFile() && textExtensions.has(path.extname(entry.name))) {
      files.push(filePath);
    }
  }
  return files;
}

const files = await listFiles(root).catch((error) => {
  throw new Error(`Client bundle directory is unavailable: ${error.message}`);
});
assert.ok(files.length, "No text assets were found in the client bundle.");

const findings = [];
for (const filePath of files) {
  const source = await readFile(filePath, "utf8");
  if (sensitiveNamePattern.test(source)) {
    findings.push(
      `${path.relative(".", filePath)} contains a sensitive env name`,
    );
  }
  if (credentialPatterns.some((pattern) => pattern.test(source))) {
    findings.push(
      `${path.relative(".", filePath)} contains a credential pattern`,
    );
  }
}

if (findings.length) {
  throw new Error(
    `Potential server-only data in client output:\n${findings.join("\n")}`,
  );
}

console.info(
  `Scanned ${files.length} client text assets; no credential patterns found.`,
);
