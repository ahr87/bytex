import type { Pool, PoolClient } from "pg";
import { missingRequiredTableError } from "@/lib/required-table-errors";

export const initialSeedMarkerKey = "bytex_initial_content_v1";

export type InitialSeedOutcome = "seeded" | "skipped";

export async function runInitialSeed<Database>(
  pool: Pick<Pool, "connect">,
  createDatabase: (client: PoolClient) => Database,
  seedContent: (database: Database) => Promise<void>,
): Promise<InitialSeedOutcome> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext('bytex:initial-content-seed'))",
    );
    const existing = await client.query<{
      has_pages: boolean;
      has_marker: boolean;
    }>(
      `SELECT
         EXISTS (SELECT 1 FROM pages) AS has_pages,
         EXISTS (
           SELECT 1
           FROM initial_seed_markers
           WHERE seed_key = $1
         ) AS has_marker`,
      [initialSeedMarkerKey],
    );

    if (existing.rows[0]?.has_pages || existing.rows[0]?.has_marker) {
      await client.query("COMMIT");
      return "skipped";
    }

    await seedContent(createDatabase(client));
    await client.query(
      "INSERT INTO initial_seed_markers (seed_key) VALUES ($1)",
      [initialSeedMarkerKey],
    );
    await client.query("COMMIT");
    return "seeded";
  } catch (error) {
    await client.query("ROLLBACK");
    throw missingRequiredTableError("Initial content seed", error) ?? error;
  } finally {
    client.release();
  }
}
