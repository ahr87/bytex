import { pool } from "@/db/client";
import {
  legalContent,
  legalLastUpdatedAt,
  legacyLegalSeedRows,
  privacyTrackingCopy,
} from "@/lib/legal-content";

export async function backfillLegacyLegalContent() {
  const client = await pool.connect();
  let updatedSections = 0;
  let updatedPages = 0;
  let updatedDrafts = 0;

  try {
    await client.query("BEGIN");
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext('bytex:legal-content-seed'))",
    );

    for (const locale of ["ar", "en"] as const) {
      for (const slug of ["privacy", "terms"] as const) {
        const current = legalContent[locale][slug];
        const legacy = legacyLegalSeedRows[locale][slug];
        const section = await client.query(
          `UPDATE sections
           SET content = jsonb_set(
             jsonb_set(
               content,
               '{title}',
               CASE
                 WHEN content->>'title' = $2::text
                   THEN to_jsonb($3::text)
                 ELSE COALESCE(content->'title', 'null'::jsonb)
               END,
               true
             ),
             '{body}',
             CASE
               WHEN content->>'body' = $4::text
                 THEN to_jsonb($5::text)
               ELSE COALESCE(content->'body', 'null'::jsonb)
             END,
             true
           ),
           updated_at = GREATEST(updated_at, $6::timestamptz)
           WHERE seed_key = $1::text
             AND type = 'rich_text'
             AND deleted_at IS NULL
             AND (
               content->>'body' = $4::text
               OR content->>'title' = $2::text
               OR updated_at < $6::timestamptz
             )`,
          [
            legacy.seedKey,
            legacy.legacyTitle,
            current.title,
            legacy.legacyBody,
            current.body,
            legalLastUpdatedAt,
          ],
        );
        updatedSections += section.rowCount ?? 0;

        const page = await client.query(
          `UPDATE pages
           SET seo_description = $1::text
           WHERE slug = $2::text
             AND locale::text = $3::text
             AND seo_description = $4::text
             AND deleted_at IS NULL`,
          [current.seoDescription, slug, locale, legacy.legacySeoDescription],
        );
        updatedPages += page.rowCount ?? 0;

        const draft = await client.query(
          `UPDATE admin_drafts AS draft
           SET payload = jsonb_set(
             jsonb_set(
               draft.payload,
               '{sections}',
               COALESCE(
                 (
                   SELECT jsonb_agg(
                     CASE
                       WHEN item.section->>'type' = 'rich_text' THEN
                         jsonb_set(
                           jsonb_set(
                             item.section,
                             '{content,title}',
                             CASE
                                WHEN item.section->'content'->>'title' = $6::text
                                  THEN to_jsonb($8::text)
                               ELSE COALESCE(
                                 item.section->'content'->'title',
                                 'null'::jsonb
                               )
                             END,
                             true
                           ),
                           '{content,body}',
                           CASE
                              WHEN item.section->'content'->>'body' = $7::text
                                THEN to_jsonb($9::text)
                             ELSE COALESCE(
                               item.section->'content'->'body',
                               'null'::jsonb
                             )
                           END,
                           true
                         )
                       ELSE item.section
                     END
                     ORDER BY item.ordinal
                   )
                   FROM jsonb_array_elements(draft.payload->'sections')
                     WITH ORDINALITY AS item(section, ordinal)
                 ),
                 '[]'::jsonb
               ),
               true
             ),
             '{seoDescription}',
             CASE
                WHEN draft.payload->>'seoDescription' = $3::text
                  THEN to_jsonb($4::text)
               ELSE COALESCE(draft.payload->'seoDescription', 'null'::jsonb)
             END,
             true
           ),
           updated_at = GREATEST(draft.updated_at, $5::timestamptz)
           FROM pages
           WHERE draft.entity_type = 'page'
             AND draft.entity_id = pages.id::text
             AND pages.slug = $1::text
             AND pages.locale::text = $2::text
             AND pages.deleted_at IS NULL
             AND jsonb_typeof(draft.payload->'sections') = 'array'
             AND (
                draft.payload->>'seoDescription' = $3::text
               OR EXISTS (
                 SELECT 1
                  FROM jsonb_array_elements(draft.payload->'sections')
                    AS draft_section(section)
                 WHERE section->>'type' = 'rich_text'
                   AND (
                      section->'content'->>'title' = $6::text
                      OR section->'content'->>'body' = $7::text
                   )
               )
             )`,
          [
            slug,
            locale,
            legacy.legacySeoDescription,
            current.seoDescription,
            legalLastUpdatedAt,
            legacy.legacyTitle,
            legacy.legacyBody,
            current.title,
            current.body,
          ],
        );
        updatedDrafts += draft.rowCount ?? 0;

        if (slug === "privacy") {
          const previousTrackingCopy = privacyTrackingCopy[locale].previous;
          const currentTrackingCopy = privacyTrackingCopy[locale].current;
          const sectionCopy = await client.query(
            `UPDATE sections
             SET content = jsonb_set(
                   content,
                   '{body}',
                   to_jsonb(replace(content->>'body', $2::text, $3::text)),
                   true
                 ),
                 updated_at = GREATEST(updated_at, $4::timestamptz)
             WHERE seed_key = $1::text
               AND type = 'rich_text'
               AND deleted_at IS NULL
               AND position($2::text in content->>'body') > 0`,
            [
              legacy.seedKey,
              previousTrackingCopy,
              currentTrackingCopy,
              legalLastUpdatedAt,
            ],
          );
          updatedSections += sectionCopy.rowCount ?? 0;

          const draftCopy = await client.query(
            `UPDATE admin_drafts AS draft
             SET payload = jsonb_set(
                   draft.payload,
                   '{sections}',
                   (
                     SELECT jsonb_agg(
                       CASE
                         WHEN item.section->>'type' = 'rich_text'
                           AND position(
                             $1::text in item.section->'content'->>'body'
                           ) > 0
                         THEN jsonb_set(
                           item.section,
                           '{content,body}',
                           to_jsonb(replace(
                             item.section->'content'->>'body',
                             $1::text,
                             $2::text
                           )),
                           true
                         )
                         ELSE item.section
                       END
                       ORDER BY item.ordinal
                     )
                     FROM jsonb_array_elements(draft.payload->'sections')
                       WITH ORDINALITY AS item(section, ordinal)
                   ),
                   true
                 ),
                 updated_at = GREATEST(draft.updated_at, $4::timestamptz)
             FROM pages
             WHERE draft.entity_type = 'page'
               AND draft.entity_id = pages.id::text
               AND pages.slug = 'privacy'
               AND pages.locale::text = $3::text
               AND pages.deleted_at IS NULL
               AND jsonb_typeof(draft.payload->'sections') = 'array'
               AND EXISTS (
                 SELECT 1
                 FROM jsonb_array_elements(draft.payload->'sections')
                   AS item(section)
                 WHERE section->>'type' = 'rich_text'
                   AND position(
                     $1::text in section->'content'->>'body'
                   ) > 0
               )`,
            [
              previousTrackingCopy,
              currentTrackingCopy,
              locale,
              legalLastUpdatedAt,
            ],
          );
          updatedDrafts += draftCopy.rowCount ?? 0;
        }
      }
    }

    await client.query("COMMIT");
    return { updatedDrafts, updatedPages, updatedSections };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
