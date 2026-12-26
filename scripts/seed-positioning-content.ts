import "dotenv/config";
import { pool } from "@/db/client";
import { backfillPositioningContent } from "@/lib/positioning-content-seed";

backfillPositioningContent()
  .then((result) => {
    console.info(
      result
        ? `Store-designs copy applied: ${JSON.stringify(result)}`
        : "Store-designs copy already applied, skipping.",
    );
  })
  .catch((error: unknown) => {
    console.error("Store-designs copy update failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
