import type { Pool } from "pg";
import { missingRequiredTableError } from "@/lib/required-table-errors";

export function baghdadDay(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Baghdad",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

export function isMaintenanceDue(
  lastRunDate: string | null,
  currentDay: string,
) {
  return lastRunDate !== currentDay;
}

const jobName = "daily_analytics_and_retention";

const rollupSql = `
WITH base AS (
  SELECT
    (created_at AT TIME ZONE 'Asia/Baghdad')::date AS day,
    type::text AS event_type,
    COALESCE(visitor_hash, session_id) AS visitor,
    path,
    locale::text AS locale,
    COALESCE(
      NULLIF(utm_source, ''),
      NULLIF(
        lower(
          CASE
            WHEN referrer ~ '^https?://' THEN split_part(split_part(referrer, '://', 2), '/', 1)
            ELSE referrer
          END
        ),
        ''
      ),
      'direct'
    ) AS source,
    COALESCE(NULLIF(device_class, ''), 'unknown') AS device
  FROM events
  WHERE (created_at AT TIME ZONE 'Asia/Baghdad')::date < $1::date
),
dimensions AS (
  SELECT day, 'total'::text AS dimension_type, 'all'::text AS dimension_key,
         'All visitors'::text AS dimension_label, event_type, visitor FROM base
  UNION ALL
  SELECT day, 'source', source, source, event_type, visitor FROM base
  UNION ALL
  SELECT day, 'page', path, path, event_type, visitor FROM base
  UNION ALL
  SELECT day, 'device', device, device, event_type, visitor FROM base
  UNION ALL
  SELECT day, 'locale', locale, locale, event_type, visitor FROM base
)
INSERT INTO daily_stats (
  day, dimension_type, dimension_key, dimension_label,
  visitors, whatsapp_visitors, calculator_visitors, quote_visitors,
  page_views, whatsapp_clicks, calculator_uses,
  quote_submissions, cta_clicks, language_switches, updated_at
)
SELECT
  day,
  dimension_type,
  dimension_key,
  dimension_label,
  COUNT(DISTINCT visitor)::integer,
  COUNT(DISTINCT visitor) FILTER (WHERE event_type = 'whatsapp_click')::integer,
  COUNT(DISTINCT visitor) FILTER (WHERE event_type IN ('quote_calculator_used', 'profit_calculator_used'))::integer,
  COUNT(DISTINCT visitor) FILTER (WHERE event_type IN ('quote_submitted', 'quote_submit'))::integer,
  COUNT(*) FILTER (WHERE event_type = 'page_view')::integer,
  COUNT(*) FILTER (WHERE event_type = 'whatsapp_click')::integer,
  COUNT(*) FILTER (WHERE event_type IN ('quote_calculator_used', 'profit_calculator_used'))::integer,
  COUNT(*) FILTER (WHERE event_type IN ('quote_submitted', 'quote_submit'))::integer,
  COUNT(*) FILTER (WHERE event_type = 'cta_click')::integer,
  COUNT(*) FILTER (WHERE event_type = 'language_switch')::integer,
  now()
FROM dimensions
GROUP BY day, dimension_type, dimension_key, dimension_label
ON CONFLICT (day, dimension_type, dimension_key) DO UPDATE SET
  dimension_label = EXCLUDED.dimension_label,
  visitors = EXCLUDED.visitors,
  whatsapp_visitors = EXCLUDED.whatsapp_visitors,
  calculator_visitors = EXCLUDED.calculator_visitors,
  quote_visitors = EXCLUDED.quote_visitors,
  page_views = EXCLUDED.page_views,
  whatsapp_clicks = EXCLUDED.whatsapp_clicks,
  calculator_uses = EXCLUDED.calculator_uses,
  quote_submissions = EXCLUDED.quote_submissions,
  cta_clicks = EXCLUDED.cta_clicks,
  language_switches = EXCLUDED.language_switches,
  updated_at = now()
`;

export type DailyMaintenanceResult =
  | {
      status: "completed";
      day: string;
      expiredLeadCount: number;
      expiredSellerLeadCount: number;
    }
  | { status: "already-ran"; day: string }
  | { status: "locked"; day: string };

export async function runDailyMaintenance(
  databasePool: Pick<Pool, "connect">,
  now = new Date(),
): Promise<DailyMaintenanceResult> {
  const client = await databasePool.connect();
  const day = baghdadDay(now);

  try {
    await client.query("BEGIN");
    const lock = await client.query<{ locked: boolean }>(
      "SELECT pg_try_advisory_xact_lock(hashtext('bytex:daily-maintenance')) AS locked",
    );
    if (!lock.rows[0]?.locked) {
      await client.query("COMMIT");
      return { status: "locked", day };
    }

    const previousRun = await client.query<{ last_run_date: string }>(
      "SELECT last_run_date::text FROM maintenance_runs WHERE job_name = $1 FOR UPDATE",
      [jobName],
    );
    if (!isMaintenanceDue(previousRun.rows[0]?.last_run_date ?? null, day)) {
      await client.query("COMMIT");
      return { status: "already-ran", day };
    }

    await client.query(
      `INSERT INTO maintenance_runs (job_name, last_run_date, updated_at)
       VALUES ($1, $2::date, now())
       ON CONFLICT (job_name) DO UPDATE
         SET last_run_date = EXCLUDED.last_run_date,
             updated_at = now()`,
      [jobName, day],
    );
    await client.query(rollupSql, [day]);
    await client.query(
      "DELETE FROM events WHERE created_at < now() - interval '90 days'",
    );

    const { rows: expiredLeads } = await client.query<{ id: number }>(
      `SELECT lead.id
       FROM leads AS lead
       WHERE COALESCE(
         (
           SELECT MAX(audit.created_at)
           FROM audit_log AS audit
           WHERE audit.entity = 'lead'
             AND audit.entity_id = lead.id::text
         ),
         lead.created_at
       ) < now() - interval '24 months'`,
    );
    const expiredIds = expiredLeads.map(({ id }) => id);
    if (expiredIds.length) {
      await client.query(
        "DELETE FROM audit_log WHERE entity = 'lead' AND entity_id = ANY($1::text[])",
        [expiredIds.map(String)],
      );
      await client.query("DELETE FROM leads WHERE id = ANY($1::int[])", [
        expiredIds,
      ]);
    }
    const { rows: expiredSellerLeads } = await client.query<{ id: number }>(
      `SELECT seller_lead.id
       FROM seller_leads AS seller_lead
       WHERE COALESCE(
         (
           SELECT MAX(audit.created_at)
           FROM audit_log AS audit
           WHERE audit.entity = 'seller_lead'
             AND audit.entity_id = seller_lead.id::text
         ),
         seller_lead.created_at
       ) < now() - interval '24 months'`,
    );
    const expiredSellerLeadIds = expiredSellerLeads.map(({ id }) => id);
    if (expiredSellerLeadIds.length) {
      await client.query(
        "DELETE FROM audit_log WHERE entity = 'seller_lead' AND entity_id = ANY($1::text[])",
        [expiredSellerLeadIds.map(String)],
      );
      await client.query(
        "DELETE FROM seller_leads WHERE id = ANY($1::int[])",
        [expiredSellerLeadIds],
      );
    }
    await client.query(
      "DELETE FROM request_rate_limits WHERE expires_at < now()",
    );
    await client.query("COMMIT");

    return {
      status: "completed",
      day,
      expiredLeadCount: expiredIds.length,
      expiredSellerLeadCount: expiredSellerLeadIds.length,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw missingRequiredTableError("Daily maintenance", error) ?? error;
  } finally {
    client.release();
  }
}
