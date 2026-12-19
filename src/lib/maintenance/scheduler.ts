import { pool } from "@/db/client";
import { runDailyMaintenance } from "./daily-maintenance";

const checkIntervalMs = 60 * 60 * 1000;
let timer: ReturnType<typeof setInterval> | null = null;

function runAndLog() {
  void runDailyMaintenance(pool)
    .then((result) => {
      if (result.status === "completed") {
        console.info(
          `Daily maintenance completed for ${result.day}; removed ${result.expiredLeadCount} expired quote leads and ${result.expiredSellerLeadCount} expired calculator leads.`,
        );
      }
    })
    .catch((error: unknown) => {
      console.error("Daily maintenance run failed.", error);
    });
}

export function startDailyMaintenanceScheduler() {
  if (timer) return;
  runAndLog();
  timer = setInterval(runAndLog, checkIntervalMs);
  timer.unref?.();
}
