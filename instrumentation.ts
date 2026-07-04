import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { suppressAppwriteSdkVersionWarnings } = await import("@/server/appwrite/suppress-sdk-version-warnings.mjs");

    suppressAppwriteSdkVersionWarnings();
    await import("./sentry.server.config");

    // Fail fast on missing critical configuration instead of surfacing lazy 500s later (M9).
    const { assertRequiredServerEnv } = await import("@/server/config/validate-env");

    assertRequiredServerEnv();

    // Recover export jobs orphaned in `processing` when a previous process died
    // mid-render: refund the debited credits and mark them failed. Runs once on boot
    // (catches deploy/crash orphans) and then periodically.
    const { reconcileStuckExportJobs } = await import("@/server/modules/export/export-service");

    const runReconcile = (): void => {
      void reconcileStuckExportJobs().catch((error: unknown) => {
        Sentry.captureException(error, { tags: { feature: "export", stage: "reconcile-sweep" } });
      });
    };

    runReconcile();

    const intervalMs = Number(process.env.EXPORT_RECONCILE_INTERVAL_MS ?? 10 * 60 * 1000);

    if (Number.isFinite(intervalMs) && intervalMs > 0) {
      const timer = setInterval(runReconcile, Math.max(60_000, intervalMs));

      timer.unref();
    }

    // Purge unclaimed guest projects whose token has expired so guest rows/storage
    // don't accumulate forever. Runs on boot and periodically.
    const { purgeExpiredGuestProjects } = await import("@/server/modules/projects/projects-service");

    const runGuestPurge = (): void => {
      void purgeExpiredGuestProjects().catch((error: unknown) => {
        Sentry.captureException(error, { tags: { feature: "projects", stage: "guest-purge-sweep" } });
      });
    };

    runGuestPurge();

    const guestPurgeIntervalMs = Number(process.env.GUEST_PROJECT_PURGE_INTERVAL_MS ?? 6 * 60 * 60 * 1000);

    if (Number.isFinite(guestPurgeIntervalMs) && guestPurgeIntervalMs > 0) {
      const guestTimer = setInterval(runGuestPurge, Math.max(60_000, guestPurgeIntervalMs));

      guestTimer.unref();
    }
  }
}

export const onRequestError = Sentry.captureRequestError;
