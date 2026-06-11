import { relations, sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Schema hand-authored to map EXACTLY onto the tables TypeORM created with
 * `synchronize: true`. Verified against the live DB (column names, types,
 * literal defaults, and the three distinct enum types). Do NOT run
 * `drizzle-kit push/generate` against the production DB — it would risk data.
 */

// Three distinct enum types exist in the DB (TypeORM created one per column).
export const projectElementsTypeEnum = pgEnum("project_elements_type_enum", [
  "star-map",
  "date",
  "divider",
  "text",
  "coordinates",
  "canvas-frame",
  "image",
]);

export const subscriptionsTierEnum = pgEnum("subscriptions_tier_enum", ["FREE", "PLUS", "PRO"]);

export const usersSubscriptionTierEnum = pgEnum("users_subscription_tier_enum", ["FREE", "PLUS", "PRO"]);

const uuidPk = () =>
  uuid("id")
    .primaryKey()
    .default(sql`uuid_generate_v4()`);

export const users = pgTable("users", {
  id: uuidPk(),
  email: varchar("email").notNull().unique(),
  passwordHash: varchar("password_hash").notNull(),
  displayName: varchar("display_name"),
  subscriptionTier: usersSubscriptionTierEnum("subscription_tier").notNull().default("FREE"),
  credits: integer("credits").notNull().default(0),
  promoCodeActivatedAt: timestamp("promo_code_activated_at", {
    withTimezone: true,
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const refreshTokens = pgTable("refresh_tokens", {
  // No default in DB — the application supplies the JTI.
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const projects = pgTable("projects", {
  id: uuidPk(),
  name: varchar("name").notNull(),
  description: text("description"),
  posterWidth: integer("poster_width").notNull().default(3508),
  posterHeight: integer("poster_height").notNull().default(4961),
  backgroundColor: varchar("background_color").notNull().default("#0f172a"),
  posterBackgroundUserImageId: uuid("poster_background_user_image_id"),
  posterBackgroundObjectFit: varchar("poster_background_object_fit", {
    length: 16,
  })
    .notNull()
    .default("cover"),
  posterBackgroundObjectPosition: varchar("poster_background_object_position", {
    length: 24,
  })
    .notNull()
    .default("center"),
  posterBackgroundImageVisible: boolean("poster_background_image_visible").notNull().default(true),
  ownerId: uuid("owner_id").references(() => users.id, {
    onDelete: "cascade",
  }),
  guestTokenHash: varchar("guest_token_hash", { length: 64 }),
  guestTokenExpiresAt: timestamp("guest_token_expires_at", {
    withTimezone: true,
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectElements = pgTable("project_elements", {
  id: uuidPk(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  type: projectElementsTypeEnum("type").notNull(),
  name: varchar("name").notNull(),
  layerOrder: integer("layer_order").notNull().default(0),
  x: doublePrecision("x").notNull().default(0),
  y: doublePrecision("y").notNull().default(0),
  width: doublePrecision("width").notNull().default(0),
  height: doublePrecision("height").notNull().default(0),
  rotation: doublePrecision("rotation").notNull().default(0),
  locked: boolean("locked").notNull().default(false),
  visible: boolean("visible").notNull().default(true),
  config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
});

export const userImages = pgTable("user_images", {
  id: uuidPk(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  displayName: varchar("display_name", { length: 255 }).notNull(),
  storageFileName: varchar("storage_file_name", { length: 255 }).notNull(),
  mimeType: varchar("mime_type", { length: 127 }).notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  widthPx: integer("width_px"),
  heightPx: integer("height_px"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const exportJobs = pgTable("export_jobs", {
  id: uuidPk(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  format: varchar("format").notNull(),
  status: varchar("status").notNull().default("processing"),
  fileName: varchar("file_name"),
  mimeType: varchar("mime_type"),
  payloadBase64: text("payload_base64"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuidPk(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tier: subscriptionsTierEnum("tier").notNull(),
  status: varchar("status").notNull().default("active"),
  source: varchar("source").notNull().default("promo_code"),
  promoCode: varchar("promo_code"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Append-only ledger of every credit grant/debit; balanceAfter snapshots the
// resulting user balance for audit. Source of truth for balance stays users.credits.
export const creditTransactions = pgTable("credit_transactions", {
  id: uuidPk(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // Signed: positive = grant, negative = debit.
  amount: integer("amount").notNull(),
  reason: varchar("reason").notNull(),
  balanceAfter: integer("balance_after").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// One row per purchase (including current mock/free purchases) — positions us for
// a real Merchant-of-Record provider later without reshaping the data model.
export const payments = pgTable("payments", {
  id: uuidPk(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // "plus_plan" | "credits_topup"
  kind: varchar("kind").notNull(),
  quantity: integer("quantity").notNull().default(1),
  amountUsdCents: integer("amount_usd_cents").notNull(),
  creditsGranted: integer("credits_granted").notNull(),
  provider: varchar("provider").notNull().default("mock"),
  status: varchar("status").notNull().default("completed"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Relations — let the projects service load elements eagerly (replaces TypeORM eager).
export const projectsRelations = relations(projects, ({ many, one }) => ({
  elements: many(projectElements),
  owner: one(users, { fields: [projects.ownerId], references: [users.id] }),
}));

export const projectElementsRelations = relations(projectElements, ({ one }) => ({
  project: one(projects, {
    fields: [projectElements.projectId],
    references: [projects.id],
  }),
}));

export type UserRow = typeof users.$inferSelect;
export type RefreshTokenRow = typeof refreshTokens.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;
export type ProjectElementRow = typeof projectElements.$inferSelect;
export type UserImageRow = typeof userImages.$inferSelect;
export type ExportJobRow = typeof exportJobs.$inferSelect;
export type SubscriptionRow = typeof subscriptions.$inferSelect;
export type CreditTransactionRow = typeof creditTransactions.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
