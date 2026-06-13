import { getEnv, requireEnv } from "@/server/config/env";

export const APPWRITE_DATABASE_IDS = ["mappy_stars_dev", "mappy_stars_prod"] as const;

function requireServerEnv(...names: string[]): string {
  for (const name of names) {
    const value = getEnv(name);

    if (value) {
      return value;
    }
  }

  throw new Error(`Missing required environment variable: one of ${names.join(", ")}`);
}

export function getAppwriteEndpoint(): string {
  return requireServerEnv("APPWRITE_ENDPOINT", "NEXT_PUBLIC_APPWRITE_ENDPOINT");
}

export function getAppwriteProjectId(): string {
  return requireServerEnv("APPWRITE_PROJECT_ID", "NEXT_PUBLIC_APPWRITE_PROJECT_ID");
}

export function getAppwriteDatabaseId(): string {
  return requireEnv("APPWRITE_DATABASE_ID");
}

export function getAppwriteStorageBucket(): string {
  return requireEnv("APPWRITE_STORAGE_BUCKET");
}

export function getAppwriteApiKey(): string {
  return requireEnv("APPWRITE_API_KEY");
}
