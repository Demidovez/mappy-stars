import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { suppressAppwriteSdkVersionWarnings } from "../src/server/appwrite/suppress-sdk-version-warnings.mjs";
import { Client, TablesDB } from "node-appwrite";

suppressAppwriteSdkVersionWarnings();

export const DATABASE_IDS = ["mappy_stars_dev", "mappy_stars_prod"];

export function loadEnvFile() {
  try {
    const envPath = resolve(process.cwd(), ".env");
    const content = readFileSync(envPath, "utf8");

    for (const line of content.split("\n")) {
      const trimmed = line.trim();

      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }

      const eq = trimmed.indexOf("=");

      if (eq === -1) {
        continue;
      }

      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();

      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }

      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch {
    /* optional .env */
  }
}

export function getAppwriteEnv() {
  const endpoint = process.env.APPWRITE_ENDPOINT ?? process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
  const projectId = process.env.APPWRITE_PROJECT_ID ?? process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
  const apiKey = process.env.APPWRITE_API_KEY;

  if (!endpoint || !projectId || !apiKey) {
    console.error(
      "Missing APPWRITE_ENDPOINT (or NEXT_PUBLIC_APPWRITE_ENDPOINT), APPWRITE_PROJECT_ID (or NEXT_PUBLIC_APPWRITE_PROJECT_ID), or APPWRITE_API_KEY",
    );
    process.exit(1);
  }

  return { endpoint, projectId, apiKey };
}

export function createTablesDbClient() {
  const { endpoint, projectId, apiKey } = getAppwriteEnv();
  const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);

  return new TablesDB(client);
}

export async function ignoreConflict(fn) {
  try {
    await fn();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (
      message.includes("already exists") ||
      message.includes("Attribute already exists") ||
      message.includes("already an index with the same attributes")
    ) {
      return;
    }

    throw error;
  }
}

export async function ignoreNotFound(fn) {
  try {
    await fn();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (
      message.includes("not found") ||
      message.includes("could not be found") ||
      message.includes("Column with the requested ID")
    ) {
      return false;
    }

    throw error;
  }

  return true;
}
