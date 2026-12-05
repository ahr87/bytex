import "dotenv/config";
import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { getDatabaseConnection } from "./database-cli-utils.mjs";

const { environment: pgEnvironment, target } = getDatabaseConnection();
console.log(`Restore target host: ${target}`);

if (process.env.CONFIRM_RESTORE !== "yes") {
  throw new Error(
    "Restore refused. Review the target above, then set CONFIRM_RESTORE=yes to proceed.",
  );
}

const requestedFile = process.argv[2];
if (!requestedFile) {
  throw new Error("Usage: npm run db:restore -- backups/<timestamp>.dump");
}

const backupDirectory = path.resolve("backups");
const backupFile = path.resolve(requestedFile);
const relativeFile = path.relative(backupDirectory, backupFile);
if (
  relativeFile.startsWith("..") ||
  path.isAbsolute(relativeFile) ||
  !existsSync(backupFile) ||
  !statSync(backupFile).isFile()
) {
  throw new Error("Restore file must be an existing file inside ./backups.");
}

console.warn(
  "WARNING: pg_restore will replace matching objects from this dump in the target database.",
);
const result = spawnSync(
  "pg_restore",
  [
    "--clean",
    "--if-exists",
    "--no-owner",
    "--no-privileges",
    "--exit-on-error",
    "--single-transaction",
    backupFile,
  ],
  {
    env: {
      ...Object.fromEntries(
        Object.entries(process.env).filter(([key]) => key !== "DATABASE_URL"),
      ),
      ...pgEnvironment,
    },
    stdio: "inherit",
  },
);

if (result.error) {
  throw new Error(`Could not run pg_restore: ${result.error.message}`);
}
process.exitCode = result.status ?? 1;
