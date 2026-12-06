import "dotenv/config";
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { getDatabaseConnection } from "./database-cli-utils.mjs";

const { environment: pgEnvironment, target } = getDatabaseConnection();
const backupDirectory = path.resolve("backups");
mkdirSync(backupDirectory, { recursive: true });

const timestamp = new Date().toISOString().replace(/[:.]/gu, "-");
const outputFile = path.join(backupDirectory, `${timestamp}.dump`);
console.log(`Backup source host: ${target}`);
console.log(
  `Writing custom-format dump to ${path.relative(process.cwd(), outputFile)}`,
);

const result = spawnSync(
  "pg_dump",
  ["--format=custom", "--no-owner", "--no-privileges", "--file", outputFile],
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

if (result.error || result.status !== 0) {
  rmSync(outputFile, { force: true });
  if (result.error) {
    throw new Error(`Could not run pg_dump: ${result.error.message}`);
  }
  process.exitCode = result.status ?? 1;
} else {
  console.log("Backup completed.");
}
