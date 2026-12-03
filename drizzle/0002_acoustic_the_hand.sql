CREATE TYPE "public"."site_locale" AS ENUM('ar', 'en');--> statement-breakpoint
DROP INDEX "faqs_question_unique";--> statement-breakpoint
DROP INDEX "pages_slug_unique";--> statement-breakpoint
DROP INDEX "portfolio_items_seed_key_unique";--> statement-breakpoint
ALTER TABLE "addons" ADD COLUMN "name_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "addons" ADD COLUMN "unit_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "faqs" ADD COLUMN "locale" "site_locale" DEFAULT 'ar' NOT NULL;--> statement-breakpoint
ALTER TABLE "pages" ADD COLUMN "locale" "site_locale" DEFAULT 'ar' NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "name_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "badge_en" text;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "features_en" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "portfolio_items" ADD COLUMN "locale" "site_locale" DEFAULT 'ar' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "default_seo_title_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "default_seo_description_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "primary_cta_text_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "testimonials" ADD COLUMN "locale" "site_locale" DEFAULT 'ar' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "faqs_question_locale_unique" ON "faqs" USING btree ("question","locale");--> statement-breakpoint
CREATE UNIQUE INDEX "pages_slug_locale_unique" ON "pages" USING btree ("slug","locale");--> statement-breakpoint
CREATE UNIQUE INDEX "portfolio_items_seed_key_locale_unique" ON "portfolio_items" USING btree ("seed_key","locale");