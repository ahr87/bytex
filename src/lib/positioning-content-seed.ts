import type { PoolClient } from "pg";
import { pool } from "@/db/client";
import {
  perfumeDemo,
  replacePositioningCopy,
  repositionSection,
} from "@/lib/content/positioning-copy";

export const positioningMarkerKey = "bytex_positioning_store_designs_v1";

type JsonRecord = Record<string, unknown>;

const changed = (before: unknown, after: unknown) =>
  JSON.stringify(before) !== JSON.stringify(after);

async function updateSections(client: PoolClient) {
  const { rows } = await client.query<{
    id: number;
    type: string;
    sort_order: number;
    visible: boolean;
    content: JsonRecord;
    locale: "ar" | "en";
  }>(
    `SELECT s.id, s.type::text AS type, s.sort_order, s.visible, s.content,
            p.locale::text AS locale
     FROM sections s JOIN pages p ON p.id = s.page_id
     WHERE s.deleted_at IS NULL AND p.deleted_at IS NULL
     ORDER BY s.id FOR UPDATE OF s`,
  );
  let updated = 0;
  for (const row of rows) {
    const content = repositionSection(row.type, row.locale, row.content);
    if (!changed(row.content, content)) continue;
    // Keep the previous copy restorable from the admin revision history.
    await client.query(
      `INSERT INTO section_revisions (section_id, snapshot, action)
       VALUES ($1, $2::jsonb, 'before_update')`,
      [
        row.id,
        JSON.stringify({
          id: row.id,
          type: row.type,
          sortOrder: row.sort_order,
          visible: row.visible,
          deleted: false,
          content: row.content,
        }),
      ],
    );
    await client.query(
      "UPDATE sections SET content = $2::jsonb, updated_at = now() WHERE id = $1",
      [row.id, JSON.stringify(content)],
    );
    updated += 1;
  }
  return updated;
}

async function updateTextColumns(
  client: PoolClient,
  table: "pages" | "plans",
  columns: string[],
) {
  const { rows } = await client.query<JsonRecord & { id: number }>(
    `SELECT id, ${columns.join(", ")} FROM ${table} ORDER BY id FOR UPDATE`,
  );
  let updated = 0;
  for (const row of rows) {
    const next = replacePositioningCopy(row);
    if (!changed(row, next)) continue;
    await client.query(
      `UPDATE ${table}
       SET ${columns.map((column, index) => `${column} = $${index + 2}`).join(", ")}
       WHERE id = $1`,
      [row.id, ...columns.map((column) => next[column])],
    );
    updated += 1;
  }
  return updated;
}

async function updateDrafts(client: PoolClient) {
  const { rows } = await client.query<{
    draft_key: string;
    payload: JsonRecord;
  }>("SELECT draft_key, payload FROM admin_drafts FOR UPDATE");
  let updated = 0;
  for (const row of rows) {
    const payload = replacePositioningCopy(row.payload);
    if (!changed(row.payload, payload)) continue;
    await client.query(
      "UPDATE admin_drafts SET payload = $2::jsonb, updated_at = now() WHERE draft_key = $1",
      [row.draft_key, JSON.stringify(payload)],
    );
    updated += 1;
  }
  return updated;
}

/** Swaps the placeholder drawings for the real demo; edited items stay put. */
async function updatePortfolio(client: PoolClient) {
  const perfume = await client.query(
    `UPDATE portfolio_items
     SET cover_image_url = $1, gallery = ARRAY[$1::text], url = $2,
         title = CASE title
           WHEN 'متجر عطور تجريبي' THEN 'نموذج متجر العطور'
           WHEN 'Demo fragrance store' THEN 'Perfume store'
           ELSE title END
     WHERE seed_key = 'demo:perfume'
       AND cover_image_url = '/demo-perfume.svg' AND url IS NULL`,
    [perfumeDemo.coverImageUrl, perfumeDemo.url],
  );
  const clothing = await client.query(
    `UPDATE portfolio_items SET visible = false
     WHERE seed_key = 'demo:clothing' AND visible
       AND cover_image_url = '/demo-clothing.svg' AND url IS NULL`,
  );
  return (perfume.rowCount ?? 0) + (clothing.rowCount ?? 0);
}

/**
 * Runs once per database. The marker means later admin edits, including going
 * back to the old wording on purpose, are never overwritten by a restart.
 */
export async function backfillPositioningContent() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const marker = await client.query(
      `INSERT INTO initial_seed_markers (seed_key) VALUES ($1)
       ON CONFLICT DO NOTHING`,
      [positioningMarkerKey],
    );
    if (!marker.rowCount) {
      await client.query("COMMIT");
      return null;
    }
    const result = {
      sections: await updateSections(client),
      pages: await updateTextColumns(client, "pages", [
        "title",
        "seo_title",
        "seo_description",
      ]),
      plans: await updateTextColumns(client, "plans", [
        "badge",
        "badge_en",
        "features",
        "features_en",
      ]),
      portfolio: await updatePortfolio(client),
      drafts: await updateDrafts(client),
    };
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
