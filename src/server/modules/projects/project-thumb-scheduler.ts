import * as Sentry from "@sentry/nextjs";

/** Fire-and-forget wrapper: background thumb renders must never surface an unhandled rejection. */
export function scheduleProjectThumbRefresh(projectId: string, contentSignature: string): void {
  void import("./project-thumb-service")
    .then(({ runProjectThumbRefresh }) => runProjectThumbRefresh(projectId, contentSignature))
    .catch((error: unknown) => {
      Sentry.captureException(error, {
        tags: { feature: "projects", stage: "thumb-render" },
        extra: { projectId, contentSignature },
      });
    });
}
