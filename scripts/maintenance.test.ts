import assert from "node:assert/strict";
import test from "node:test";
import type { Pool } from "pg";
import {
  baghdadDay,
  isMaintenanceDue,
  runDailyMaintenance,
} from "@/lib/maintenance/daily-maintenance";

function fakePool(
  handler: (
    query: string,
    values?: unknown[],
  ) => { rows?: Record<string, unknown>[]; rowCount?: number | null },
) {
  const queries: { query: string; values?: unknown[] }[] = [];
  const client = {
    async query(query: string, values?: unknown[]) {
      queries.push({ query, values });
      const result = handler(query, values);
      return { rows: result.rows ?? [], rowCount: result.rowCount ?? 0 };
    },
    release() {},
  };
  return {
    queries,
    pool: {
      async connect() {
        return client;
      },
    } as unknown as Pick<Pool, "connect">,
  };
}

test("maintenance day follows Asia/Baghdad calendar dates", () => {
  assert.equal(baghdadDay(new Date("2026-12-13T21:30:00.000Z")), "2026-12-14");
  assert.equal(baghdadDay(new Date("2026-12-14T21:30:00.000Z")), "2026-12-15");
});

test("a maintenance run is due once per Baghdad date", () => {
  assert.equal(isMaintenanceDue(null, "2026-12-14"), true);
  assert.equal(isMaintenanceDue("2026-12-13", "2026-12-14"), true);
  assert.equal(isMaintenanceDue("2026-12-14", "2026-12-14"), false);
});

test("a competing app instance skips the destructive maintenance queries", async () => {
  const database = fakePool((query) => {
    if (query.includes("pg_try_advisory_xact_lock")) {
      return { rows: [{ locked: false }] };
    }
    return {};
  });

  const result = await runDailyMaintenance(
    database.pool,
    new Date("2026-12-14T12:00:00.000Z"),
  );

  assert.deepEqual(result, { status: "locked", day: "2026-12-14" });
  assert.equal(
    database.queries.some(({ query }) => query.includes("DELETE FROM leads")),
    false,
  );
  assert.equal(
    database.queries.some(({ query }) =>
      query.includes("DELETE FROM seller_leads"),
    ),
    false,
  );
  assert.equal(
    database.queries.some(({ query }) =>
      query.includes("INSERT INTO maintenance_runs"),
    ),
    false,
  );
});

test("a completed Baghdad day is not processed again", async () => {
  const database = fakePool((query) => {
    if (query.includes("pg_try_advisory_xact_lock")) {
      return { rows: [{ locked: true }] };
    }
    if (query.includes("SELECT last_run_date::text")) {
      return { rows: [{ last_run_date: "2026-12-14" }] };
    }
    return {};
  });

  const result = await runDailyMaintenance(
    database.pool,
    new Date("2026-12-14T12:00:00.000Z"),
  );

  assert.deepEqual(result, { status: "already-ran", day: "2026-12-14" });
  assert.equal(
    database.queries.some(({ query }) => query.includes("DELETE FROM leads")),
    false,
  );
  assert.equal(
    database.queries.some(({ query }) =>
      query.includes("DELETE FROM seller_leads"),
    ),
    false,
  );
  assert.equal(
    database.queries.some(({ query }) =>
      query.includes("INSERT INTO maintenance_runs"),
    ),
    false,
  );
});

test("maintenance records the day and deletes inactive quote and calculator leads", async () => {
  const database = fakePool((query) => {
    if (query.includes("pg_try_advisory_xact_lock")) {
      return { rows: [{ locked: true }] };
    }
    if (query.includes("SELECT last_run_date::text")) return { rows: [] };
    if (query.includes("SELECT lead.id")) return { rows: [{ id: 41 }] };
    if (query.includes("SELECT seller_lead.id")) return { rows: [{ id: 52 }] };
    return {};
  });

  const result = await runDailyMaintenance(
    database.pool,
    new Date("2026-12-14T12:00:00.000Z"),
  );

  assert.deepEqual(result, {
    status: "completed",
    day: "2026-12-14",
    expiredLeadCount: 1,
    expiredSellerLeadCount: 1,
  });
  const marker = database.queries.find(({ query }) =>
    query.includes("INSERT INTO maintenance_runs"),
  );
  assert.deepEqual(marker?.values, [
    "daily_analytics_and_retention",
    "2026-12-14",
  ]);
  assert.ok(
    database.queries.some(({ query }) =>
      query.includes("DELETE FROM audit_log"),
    ),
  );
  assert.ok(
    database.queries.some(({ query }) => query.includes("DELETE FROM leads")),
  );
  assert.ok(
    database.queries.some(({ query }) =>
      query.includes("DELETE FROM seller_leads"),
    ),
  );
  const expiredLeadQuery = database.queries.find(({ query }) =>
    query.includes("SELECT lead.id"),
  );
  assert.match(expiredLeadQuery?.query ?? "", /MAX\(audit\.created_at\)/u);
  assert.match(
    expiredLeadQuery?.query ?? "",
    /< now\(\) - interval '24 months'/u,
  );
  const expiredSellerLeadQuery = database.queries.find(({ query }) =>
    query.includes("SELECT seller_lead.id"),
  );
  assert.match(
    expiredSellerLeadQuery?.query ?? "",
    /MAX\(audit\.created_at\)/u,
  );
  assert.match(
    expiredSellerLeadQuery?.query ?? "",
    /< now\(\) - interval '24 months'/u,
  );
});

test("a missing required table reports the migration needed", async () => {
  const database = fakePool((query) => {
    if (query.includes("pg_try_advisory_xact_lock")) {
      return { rows: [{ locked: true }] };
    }
    if (query.includes("SELECT last_run_date::text")) {
      throw Object.assign(
        new Error('relation "maintenance_runs" does not exist'),
        { code: "42P01" },
      );
    }
    return {};
  });

  await assert.rejects(
    runDailyMaintenance(database.pool, new Date("2026-12-14T12:00:00.000Z")),
    /Daily maintenance stopped because "maintenance_runs" is missing/u,
  );
});
