#!/usr/bin/env node
/**
 * Idempotent Appwrite TablesDB bootstrap for mappy_stars_dev and mappy_stars_prod.
 *
 * Usage:
 *   APPWRITE_API_KEY=... NEXT_PUBLIC_APPWRITE_ENDPOINT=... NEXT_PUBLIC_APPWRITE_PROJECT_ID=... \
 *     node scripts/appwrite-bootstrap.mjs
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { suppressAppwriteSdkVersionWarnings } from "../src/server/appwrite/suppress-sdk-version-warnings.mjs";
import { Client, Storage, TablesDB, TablesDBIndexType } from "node-appwrite";

suppressAppwriteSdkVersionWarnings();

const DATABASE_IDS = ["mappy_stars_dev", "mappy_stars_prod"];

function loadEnvFile() {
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

loadEnvFile();

const endpoint = process.env.APPWRITE_ENDPOINT ?? process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID ?? process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;

if (!endpoint || !projectId || !apiKey) {
  console.error(
    "Missing APPWRITE_ENDPOINT (or NEXT_PUBLIC_APPWRITE_ENDPOINT), APPWRITE_PROJECT_ID (or NEXT_PUBLIC_APPWRITE_PROJECT_ID), or APPWRITE_API_KEY",
  );
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const tablesDb = new TablesDB(client);
const storage = new Storage(client);

const STORAGE_BUCKETS = [
  { bucketId: "mappy-stars-dev-user-images", name: "Mappy Stars Dev User Images" },
  { bucketId: "mappy-stars-prod-user-images", name: "Mappy Stars Prod User Images" },
];

const tablePermissions = [];

async function ignoreConflict(fn) {
  try {
    await fn();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    // Tolerate re-runs: a same-name attribute/table conflict, or an equivalent
    // index that already exists under a different name (Appwrite rejects a
    // duplicate set of indexed attributes/orders).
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

async function ensureDatabase(databaseId, name) {
  await ignoreConflict(async () => {
    await tablesDb.create({ databaseId, name });
    console.log(`[bootstrap] created database ${databaseId}`);
  });
}

async function ensureTable(databaseId, tableId, name) {
  await ignoreConflict(async () => {
    await tablesDb.createTable({
      databaseId,
      tableId,
      name,
      permissions: tablePermissions,
      rowSecurity: false,
      enabled: true,
    });
    console.log(`[bootstrap] created table ${databaseId}/${tableId}`);
  });
}

async function ensureVarchar(databaseId, tableId, key, size, required = false) {
  await ignoreConflict(() => tablesDb.createVarcharColumn({ databaseId, tableId, key, size, required }));
}

async function ensureText(databaseId, tableId, key, required = false) {
  await ignoreConflict(() => tablesDb.createTextColumn({ databaseId, tableId, key, required }));
}

async function ensureLongtext(databaseId, tableId, key, required = false) {
  await ignoreConflict(() => tablesDb.createLongtextColumn({ databaseId, tableId, key, required }));
}

async function ensureInteger(databaseId, tableId, key, required = false, xdefault) {
  await ignoreConflict(() => tablesDb.createIntegerColumn({ databaseId, tableId, key, required, xdefault }));
}

async function ensureFloat(databaseId, tableId, key, required = false, xdefault) {
  await ignoreConflict(() => tablesDb.createFloatColumn({ databaseId, tableId, key, required, xdefault }));
}

async function ensureBoolean(databaseId, tableId, key, required = false, xdefault) {
  await ignoreConflict(() => tablesDb.createBooleanColumn({ databaseId, tableId, key, required, xdefault }));
}

async function ensureDatetime(databaseId, tableId, key, required = false) {
  await ignoreConflict(() => tablesDb.createDatetimeColumn({ databaseId, tableId, key, required }));
}

async function ensureEnum(databaseId, tableId, key, elements, required = false, xdefault) {
  await ignoreConflict(() => tablesDb.createEnumColumn({ databaseId, tableId, key, elements, required, xdefault }));
}

async function ensureIndex(databaseId, tableId, key, type, columns) {
  await ignoreConflict(() => tablesDb.createIndex({ databaseId, tableId, key, type, columns }));
}

async function bootstrapUsers(databaseId) {
  const tableId = "users";

  await ensureTable(databaseId, tableId, "Users");
  await ensureVarchar(databaseId, tableId, "email", 320, true);
  await ensureVarchar(databaseId, tableId, "displayName", 255, false);
  await ensureVarchar(databaseId, tableId, "avatarColor", 32, false);
  await ensureVarchar(databaseId, tableId, "avatarUrl", 2048, false);
  await ensureEnum(databaseId, tableId, "subscriptionTier", ["FREE", "PLUS", "PRO"], true);
  await ensureInteger(databaseId, tableId, "credits", true);
  await ensureDatetime(databaseId, tableId, "promoCodeActivatedAt", false);
  await ensureDatetime(databaseId, tableId, "createdAt", true);
  await ensureDatetime(databaseId, tableId, "updatedAt", true);
  await ensureIndex(databaseId, tableId, "idx_email", TablesDBIndexType.Key, ["email"]);
}

async function bootstrapProjects(databaseId) {
  const tableId = "projects";

  await ensureTable(databaseId, tableId, "Projects");
  await ensureVarchar(databaseId, tableId, "name", 255, true);
  await ensureText(databaseId, tableId, "description", false);
  await ensureInteger(databaseId, tableId, "posterWidth", true);
  await ensureInteger(databaseId, tableId, "posterHeight", true);
  await ensureVarchar(databaseId, tableId, "backgroundColor", 32, true);
  await ensureVarchar(databaseId, tableId, "posterBackgroundUserImageId", 64, false);
  await ensureVarchar(databaseId, tableId, "posterBackgroundObjectFit", 16, true);
  await ensureVarchar(databaseId, tableId, "posterBackgroundObjectPosition", 24, true);
  await ensureBoolean(databaseId, tableId, "posterBackgroundImageVisible", true);
  await ensureVarchar(databaseId, tableId, "ownerId", 64, false);
  await ensureVarchar(databaseId, tableId, "guestTokenHash", 64, false);
  await ensureDatetime(databaseId, tableId, "guestTokenExpiresAt", false);
  await ensureDatetime(databaseId, tableId, "createdAt", true);
  await ensureDatetime(databaseId, tableId, "updatedAt", true);
  await ensureIndex(databaseId, tableId, "idx_ownerId", TablesDBIndexType.Key, ["ownerId"]);
  await ensureIndex(databaseId, tableId, "idx_poster_bg_image", TablesDBIndexType.Key, ["posterBackgroundUserImageId"]);
}

async function bootstrapProjectElements(databaseId) {
  const tableId = "project_elements";

  await ensureTable(databaseId, tableId, "Project Elements");
  await ensureVarchar(databaseId, tableId, "projectId", 64, true);
  await ensureEnum(
    databaseId,
    tableId,
    "type",
    ["star-map", "date", "divider", "text", "coordinates", "canvas-frame", "image"],
    true,
  );
  await ensureVarchar(databaseId, tableId, "name", 255, true);
  await ensureInteger(databaseId, tableId, "layerOrder", true);
  await ensureFloat(databaseId, tableId, "x", true);
  await ensureFloat(databaseId, tableId, "y", true);
  await ensureFloat(databaseId, tableId, "width", true);
  await ensureFloat(databaseId, tableId, "height", true);
  await ensureFloat(databaseId, tableId, "rotation", true);
  await ensureBoolean(databaseId, tableId, "locked", true);
  await ensureBoolean(databaseId, tableId, "visible", true);
  await ensureLongtext(databaseId, tableId, "config", true);
  await ensureIndex(databaseId, tableId, "idx_projectId", TablesDBIndexType.Key, ["projectId"]);
}

async function bootstrapUserImages(databaseId) {
  const tableId = "user_images";

  await ensureTable(databaseId, tableId, "User Images");
  await ensureVarchar(databaseId, tableId, "userId", 64, true);
  await ensureVarchar(databaseId, tableId, "displayName", 255, true);
  await ensureVarchar(databaseId, tableId, "storageFileId", 64, true);
  await ensureVarchar(databaseId, tableId, "mimeType", 127, true);
  await ensureInteger(databaseId, tableId, "sizeBytes", true);
  await ensureInteger(databaseId, tableId, "widthPx", false);
  await ensureInteger(databaseId, tableId, "heightPx", false);
  await ensureDatetime(databaseId, tableId, "createdAt", true);
  await ensureDatetime(databaseId, tableId, "updatedAt", true);
  await ensureIndex(databaseId, tableId, "idx_userId", TablesDBIndexType.Key, ["userId"]);
}

async function bootstrapExportJobs(databaseId) {
  const tableId = "export_jobs";

  await ensureTable(databaseId, tableId, "Export Jobs");
  await ensureVarchar(databaseId, tableId, "projectId", 64, true);
  await ensureVarchar(databaseId, tableId, "userId", 64, true);
  await ensureVarchar(databaseId, tableId, "format", 32, true);
  await ensureVarchar(databaseId, tableId, "status", 32, true);
  await ensureVarchar(databaseId, tableId, "fileName", 255, false);
  await ensureVarchar(databaseId, tableId, "mimeType", 127, false);
  await ensureLongtext(databaseId, tableId, "payloadBase64", false);
  await ensureVarchar(databaseId, tableId, "storageFileId", 64, false);
  await ensureText(databaseId, tableId, "errorMessage", false);
  await ensureDatetime(databaseId, tableId, "createdAt", true);
  await ensureDatetime(databaseId, tableId, "updatedAt", true);
  await ensureIndex(databaseId, tableId, "idx_userId", TablesDBIndexType.Key, ["userId"]);
  await ensureIndex(databaseId, tableId, "idx_projectId", TablesDBIndexType.Key, ["projectId"]);
}

async function bootstrapSubscriptions(databaseId) {
  const tableId = "subscriptions";

  await ensureTable(databaseId, tableId, "Subscriptions");
  await ensureVarchar(databaseId, tableId, "userId", 64, true);
  await ensureEnum(databaseId, tableId, "tier", ["FREE", "PLUS", "PRO"], true);
  await ensureVarchar(databaseId, tableId, "status", 32, true);
  await ensureVarchar(databaseId, tableId, "source", 64, true);
  await ensureVarchar(databaseId, tableId, "promoCode", 64, false);
  await ensureDatetime(databaseId, tableId, "startedAt", true);
  await ensureDatetime(databaseId, tableId, "endedAt", false);
  await ensureDatetime(databaseId, tableId, "createdAt", true);
  await ensureIndex(databaseId, tableId, "idx_user_status", TablesDBIndexType.Key, ["userId", "status"]);
}

async function bootstrapCreditTransactions(databaseId) {
  const tableId = "credit_transactions";

  await ensureTable(databaseId, tableId, "Credit Transactions");
  await ensureVarchar(databaseId, tableId, "userId", 64, true);
  await ensureInteger(databaseId, tableId, "amount", true);
  await ensureVarchar(databaseId, tableId, "reason", 64, true);
  await ensureInteger(databaseId, tableId, "balanceAfter", true);
  await ensureLongtext(databaseId, tableId, "metadata", true);
  await ensureDatetime(databaseId, tableId, "createdAt", true);
  await ensureIndex(databaseId, tableId, "idx_userId", TablesDBIndexType.Key, ["userId"]);
  await ensureIndex(databaseId, tableId, "idx_user_reason", TablesDBIndexType.Key, ["userId", "reason"]);
}

async function bootstrapPayments(databaseId) {
  const tableId = "payments";

  await ensureTable(databaseId, tableId, "Payments");
  await ensureVarchar(databaseId, tableId, "userId", 64, true);
  await ensureVarchar(databaseId, tableId, "kind", 64, true);
  await ensureInteger(databaseId, tableId, "quantity", true);
  await ensureInteger(databaseId, tableId, "amountUsdCents", true);
  await ensureInteger(databaseId, tableId, "creditsGranted", true);
  await ensureVarchar(databaseId, tableId, "provider", 32, true);
  await ensureVarchar(databaseId, tableId, "providerRef", 128, false);
  await ensureVarchar(databaseId, tableId, "status", 32, true);
  await ensureDatetime(databaseId, tableId, "createdAt", true);
  // Idempotency backstop for fulfillment (webhook + client sync): a license can
  // be recorded at most once. NULL providerRef (mock) rows are exempt.
  await ensureIndex(databaseId, tableId, "uniq_provider_ref", TablesDBIndexType.Unique, ["provider", "providerRef"]);
  await ensureIndex(databaseId, tableId, "idx_user_kind_status", TablesDBIndexType.Key, ["userId", "kind", "status"]);
}

async function ensureStorageBucket(bucketId, name) {
  await ignoreConflict(async () => {
    await storage.createBucket({
      bucketId,
      name,
      permissions: [],
      fileSecurity: true,
      enabled: true,
    });
    console.log(`[bootstrap] created storage bucket ${bucketId}`);
  });
}

async function bootstrapStorage() {
  for (const bucket of STORAGE_BUCKETS) {
    await ensureStorageBucket(bucket.bucketId, bucket.name);
  }
}

async function bootstrapDatabase(databaseId) {
  const label = databaseId === "mappy_stars_dev" ? "Mappy Stars Dev" : "Mappy Stars Prod";

  await ensureDatabase(databaseId, label);
  await bootstrapUsers(databaseId);
  await bootstrapProjects(databaseId);
  await bootstrapProjectElements(databaseId);
  await bootstrapUserImages(databaseId);
  await bootstrapExportJobs(databaseId);
  await bootstrapSubscriptions(databaseId);
  await bootstrapCreditTransactions(databaseId);
  await bootstrapPayments(databaseId);
  console.log(`[bootstrap] done for ${databaseId}`);
}

for (const databaseId of DATABASE_IDS) {
  await bootstrapDatabase(databaseId);
}

await bootstrapStorage();

console.log("[bootstrap] all databases ready");
