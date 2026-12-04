import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set before running Drizzle commands.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: process.env.DRIZZLE_MIGRATIONS_DIR ?? "./drizzle",
  migrations: {
    schema: process.env.DRIZZLE_MIGRATIONS_SCHEMA ?? "drizzle",
  },
  dbCredentials: {
    url: databaseUrl,
  },
  strict: true,
  verbose: true,
});
