import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@/db/schema";
import { pool } from "@/db/client";
import { runInitialSeed } from "@/lib/initial-seed";
import { seedContent } from "./seed";

async function main() {
  try {
    const outcome = await runInitialSeed(
      pool,
      (client) => drizzle(client, { schema }),
      seedContent,
    );
    console.info(
      outcome === "skipped"
        ? "content exists, skipping"
        : "Initial content seed complete.",
    );
  } catch (error) {
    console.error("Initial content seed failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

void main();
