import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { suppressAppwriteSdkVersionWarnings } = await import("@/server/appwrite/suppress-sdk-version-warnings.mjs");

    suppressAppwriteSdkVersionWarnings();
    await import("./sentry.server.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
