import "server-only";

let startup: Promise<void> | undefined;

export async function ensureServerStartup() {
  if (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.NODE_ENV === "test"
  ) {
    return;
  }

  if (!startup) {
    startup = (async () => {
      const { backfillLegacyLegalContent } =
        await import("@/lib/legal-content-seed");
      await backfillLegacyLegalContent();

      const { startDailyMaintenanceScheduler } =
        await import("@/lib/maintenance/scheduler");
      startDailyMaintenanceScheduler();
    })().catch((error: unknown) => {
      startup = undefined;
      throw error;
    });
  }

  await startup;
}
