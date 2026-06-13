import { requireEnv } from "@/server/config/env";

export const APPWRITE_DATABASE_IDS = ["mappy_stars_dev", "mappy_stars_prod"] as const;

export function getAppwriteEndpoint(): string {
  return requireEnv("NEXT_PUBLIC_APPWRITE_ENDPOINT");
}

export function getAppwriteProjectId(): string {
  return requireEnv("NEXT_PUBLIC_APPWRITE_PROJECT_ID");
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
