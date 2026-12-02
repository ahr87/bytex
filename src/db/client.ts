import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL must be configured before the app can access content.",
  );
}

const globalForDatabase = globalThis as typeof globalThis & {
  postgresPool?: Pool;
};

const pool =
  globalForDatabase.postgresPool ??
  new Pool({
    connectionString,
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.postgresPool = pool;
}

export const db = drizzle(pool, { schema });
export { pool };
