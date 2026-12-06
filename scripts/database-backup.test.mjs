import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backupScript = path.join(root, "scripts/db-backup.mjs");
const restoreScript = path.join(root, "scripts/db-restore.mjs");

function fixture() {
  const directory = mkdtempSync(path.join(os.tmpdir(), "bytex-db-scripts-"));
  const bin = path.join(directory, "bin");
  mkdirSync(bin, { recursive: true });
  return { directory, bin };
}

function run(script, args, environment) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: environment.TEST_CWD,
    env: { ...process.env, ...environment },
    encoding: "utf8",
  });
}

test("backup refuses to run without a database URL", () => {
  const { directory, bin } = fixture();
  const result = run(backupScript, [], {
    TEST_CWD: directory,
    DATABASE_URL: "",
    PATH: bin,
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DATABASE_URL is required/u);
});

test("backup writes a custom dump without passing credentials as arguments", () => {
  const { directory, bin } = fixture();
  const fakeDump = path.join(bin, "pg_dump");
  writeFileSync(
    fakeDump,
    '#!/bin/sh\nwhile [ "$#" -gt 0 ]; do if [ "$1" = "--file" ]; then shift; printf \'test dump\' > "$1"; fi; shift; done\n',
  );
  chmodSync(fakeDump, 0o755);

  const result = run(backupScript, [], {
    TEST_CWD: directory,
    DATABASE_URL:
      "postgresql://test-user:test-password@db.example:5433/bytex?sslmode=require",
    PATH: `${bin}:${process.env.PATH}`,
  });

  assert.equal(result.status, 0, result.stderr);
  const dumpFiles = readdirSync(path.join(directory, "backups"));
  assert.equal(dumpFiles.length, 1);
  assert.match(dumpFiles[0], /^\d{4}-\d{2}-\d{2}T.*\.dump$/u);
  assert.equal(
    readFileSync(path.join(directory, "backups", dumpFiles[0]), "utf8"),
    "test dump",
  );
});

test("restore prints its target and refuses without explicit confirmation", () => {
  const { directory, bin } = fixture();
  const fakeRestore = path.join(bin, "pg_restore");
  writeFileSync(fakeRestore, "#!/bin/sh\nexit 0\n");
  chmodSync(fakeRestore, 0o755);
  mkdirSync(path.join(directory, "backups"), { recursive: true });
  const dumpFile = path.join(directory, "backups", "snapshot.dump");
  writeFileSync(dumpFile, "not restored");

  const result = run(restoreScript, ["backups/snapshot.dump"], {
    TEST_CWD: directory,
    DATABASE_URL: "postgresql://test-user@db.example:5433/bytex",
    CONFIRM_RESTORE: "",
    PATH: `${bin}:${process.env.PATH}`,
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stdout, /db\.example:5433\/bytex/u);
  assert.match(result.stderr, /Restore refused/u);
});

test("restore requires its dump to stay inside the backups folder", () => {
  const { directory, bin } = fixture();
  const fakeRestore = path.join(bin, "pg_restore");
  writeFileSync(fakeRestore, "#!/bin/sh\nexit 0\n");
  chmodSync(fakeRestore, 0o755);
  const outsideFile = path.join(directory, "outside.dump");
  writeFileSync(outsideFile, "not restored");

  const result = run(restoreScript, [outsideFile], {
    TEST_CWD: directory,
    DATABASE_URL: "postgresql://test-user@db.example:5433/bytex",
    CONFIRM_RESTORE: "yes",
    PATH: `${bin}:${process.env.PATH}`,
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /inside \.\/backups/u);
});
