import assert from "node:assert/strict";
import test from "node:test";
import type { Pool } from "pg";
import { runInitialSeed } from "@/lib/initial-seed";

type SeedState = {
  hasPages: boolean;
  hasMarker: boolean;
  writes: string[];
  missingTable?: string;
};

function fakePool(state: SeedState) {
  const queries: string[] = [];
  const client = {
    async query(query: string, values?: unknown[]) {
      queries.push(query);
      if (query.includes("EXISTS (SELECT 1 FROM pages)")) {
        if (state.missingTable) {
          throw Object.assign(
            new Error(`relation "${state.missingTable}" does not exist`),
            { code: "42P01" },
          );
        }
        return {
          rows: [
            {
              has_pages: state.hasPages,
              has_marker: state.hasMarker,
            },
          ],
          rowCount: 1,
        };
      }
      if (query.includes("INSERT INTO initial_seed_markers")) {
        state.hasMarker = true;
        state.writes.push(`marker:${String(values?.[0])}`);
        return { rows: [], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };

  return {
    pool: {
      async connect() {
        return client;
      },
    } as unknown as Pick<Pool, "connect">,
    queries,
  };
}

test("a second initial-seed run skips all writes", async () => {
  const state: SeedState = { hasPages: false, hasMarker: false, writes: [] };
  const database = fakePool(state);
  let seededRows = 0;
  const createDatabase = (client: unknown) => client;
  const seed = async () => {
    seededRows += 1;
    state.hasPages = true;
    state.writes.push("content");
  };

  assert.equal(
    await runInitialSeed(database.pool, createDatabase, seed),
    "seeded",
  );
  assert.deepEqual(state.writes, [
    "content",
    "marker:bytex_initial_content_v1",
  ]);
  assert.equal(seededRows, 1);

  state.writes.length = 0;
  database.queries.length = 0;
  assert.equal(
    await runInitialSeed(database.pool, createDatabase, seed),
    "skipped",
  );
  assert.deepEqual(state.writes, []);
  assert.equal(seededRows, 1);
  assert.equal(
    database.queries.some((query) =>
      /^\s*(INSERT|UPDATE|DELETE)\b/iu.test(query),
    ),
    false,
  );
});

test("a missing required table reports the migration needed", async () => {
  const database = fakePool({
    hasPages: false,
    hasMarker: false,
    writes: [],
    missingTable: "initial_seed_markers",
  });

  await assert.rejects(
    runInitialSeed(database.pool, (client) => client, async () => {}),
    /Initial content seed stopped because "initial_seed_markers" is missing/u,
  );
});

test("an existing page skips the seed without writing anything", async () => {
  const state: SeedState = { hasPages: true, hasMarker: false, writes: [] };
  const database = fakePool(state);
  let seededRows = 0;

  const outcome = await runInitialSeed(
    database.pool,
    (client) => client,
    async () => {
      seededRows += 1;
    },
  );

  assert.equal(outcome, "skipped");
  assert.equal(seededRows, 0);
  assert.deepEqual(state.writes, []);
  assert.equal(
    database.queries.some((query) =>
      /^\s*(INSERT|UPDATE|DELETE)\b/iu.test(query),
    ),
    false,
  );
});

test("an existing seed marker skips even when pages are empty", async () => {
  const state: SeedState = { hasPages: false, hasMarker: true, writes: [] };
  const database = fakePool(state);
  let seededRows = 0;

  const outcome = await runInitialSeed(
    database.pool,
    (client) => client,
    async () => {
      seededRows += 1;
    },
  );

  assert.equal(outcome, "skipped");
  assert.equal(seededRows, 0);
  assert.deepEqual(state.writes, []);
});
