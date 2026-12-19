CREATE TYPE "public"."seller_lead_status" AS ENUM('new', 'contacted', 'interviewed', 'paid', 'not_interested');--> statement-breakpoint
ALTER TYPE "public"."event_type" ADD VALUE 'profit_calculator_used' BEFORE 'quote_submitted';--> statement-breakpoint
ALTER TYPE "public"."event_type" ADD VALUE 'seller_lead_submitted' BEFORE 'language_switch';--> statement-breakpoint
CREATE TABLE "seller_leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"page" text NOT NULL,
	"orders_range" text NOT NULL,
	"main_pain" text NOT NULL,
	"calculator_snapshot" jsonb NOT NULL,
	"utm_source" text,
	"utm_campaign" text,
	"utm_content" text,
	"status" "seller_lead_status" DEFAULT 'new' NOT NULL,
	"notes" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX "seller_leads_created_at_idx" ON "seller_leads" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "seller_leads_status_created_at_idx" ON "seller_leads" USING btree ("status","created_at");