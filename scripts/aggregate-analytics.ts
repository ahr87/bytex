import "dotenv/config";
import { pool } from "@/db/client";
import { runDailyMaintenance } from "@/lib/maintenance/daily-maintenance";

runDailyMaintenance(pool)
  .then((result) => {
    console.info("Daily analytics and retention maintenance", result);
  })
  .catch((error: unknown) => {
    console.error("Daily analytics and retention maintenance failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
