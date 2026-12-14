import "dotenv/config";
import { pool } from "@/db/client";
import { backfillLegacyLegalContent } from "@/lib/legal-content-seed";

backfillLegacyLegalContent()
  .then(({ updatedDrafts, updatedPages, updatedSections }) => {
    console.info(
      `Legal content backfill complete: ${updatedSections} sections, ${updatedPages} page descriptions, and ${updatedDrafts} saved drafts updated.`,
    );
  })
  .catch((error: unknown) => {
    console.error("Legal content backfill failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
