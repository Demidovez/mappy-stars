-- Credits model: per-user balance, transaction ledger, and payment (order) records.
-- Hand-authored to match the production schema convention (see 0000_left_magik.sql).
-- Apply manually. Do NOT run drizzle-kit push/generate against production.

ALTER TABLE "users" ADD COLUMN "credits" integer DEFAULT 0 NOT NULL;--> statement-breakpoint

-- Backfill existing users with their plan's credit allotment.
UPDATE "users" SET "credits" = 500 WHERE "subscription_tier" = 'FREE';--> statement-breakpoint
UPDATE "users" SET "credits" = 5000 WHERE "subscription_tier" IN ('PLUS', 'PRO');--> statement-breakpoint

CREATE TABLE "credit_transactions" (
	"id" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"user_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"reason" varchar NOT NULL,
	"balance_after" integer NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" varchar NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"amount_usd_cents" integer NOT NULL,
	"credits_granted" integer NOT NULL,
	"provider" varchar DEFAULT 'mock' NOT NULL,
	"status" varchar DEFAULT 'completed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "credit_transactions" ADD CONSTRAINT "credit_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
