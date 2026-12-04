ALTER TYPE "public"."event_type" ADD VALUE 'quote_calculator_used' BEFORE 'quote_submit';--> statement-breakpoint
ALTER TYPE "public"."event_type" ADD VALUE 'quote_submitted' BEFORE 'quote_submit';--> statement-breakpoint
ALTER TYPE "public"."event_type" ADD VALUE 'language_switch' BEFORE 'quote_submit';--> statement-breakpoint
CREATE TABLE "daily_stats" (
	"id" serial PRIMARY KEY NOT NULL,
	"day" date NOT NULL,
	"dimension_type" text NOT NULL,
	"dimension_key" text NOT NULL,
	"dimension_label" text NOT NULL,
	"visitors" integer DEFAULT 0 NOT NULL,
	"whatsapp_visitors" integer DEFAULT 0 NOT NULL,
	"calculator_visitors" integer DEFAULT 0 NOT NULL,
	"quote_visitors" integer DEFAULT 0 NOT NULL,
	"page_views" integer DEFAULT 0 NOT NULL,
	"whatsapp_clicks" integer DEFAULT 0 NOT NULL,
	"calculator_uses" integer DEFAULT 0 NOT NULL,
	"quote_submissions" integer DEFAULT 0 NOT NULL,
	"cta_clicks" integer DEFAULT 0 NOT NULL,
	"language_switches" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "request_rate_limits" (
	"window_key" text PRIMARY KEY NOT NULL,
	"request_count" integer DEFAULT 1 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "event_id" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "locale" "site_locale" DEFAULT 'ar' NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "utm_source" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "utm_medium" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "utm_campaign" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "device_class" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "visitor_hash" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "section_id" integer;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "consented" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "lead_alert_email" text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "daily_stats_day_dimension_unique" ON "daily_stats" USING btree ("day","dimension_type","dimension_key");--> statement-breakpoint
CREATE INDEX "daily_stats_day_idx" ON "daily_stats" USING btree ("day");--> statement-breakpoint
CREATE INDEX "request_rate_limits_expires_idx" ON "request_rate_limits" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "events_event_id_unique" ON "events" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "events_created_at_idx" ON "events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "events_visitor_hash_created_idx" ON "events" USING btree ("created_at","visitor_hash");--> statement-breakpoint
UPDATE "events"
SET "referrer" = lower(regexp_replace("referrer", '^https?://([^/?#]+).*$','\1'))
WHERE "referrer" ~* '^https?://';--> statement-breakpoint
UPDATE "sections"
SET "content" = jsonb_set(
  "content",
  '{body}',
  to_jsonb($$هذه مسودة أولية قابلة للتحرير وليست نصًا قانونيًا نهائيًا. نستخدم تحليلات داخلية للطرف الأول لقياس زيارات الصفحات والتفاعل مع الموقع؛ لا تعتمد هذه التحليلات على ملفات ارتباط أو أدوات تتبع تابعة لجهات خارجية. لا يُحمّل Meta Pixel ولا تُرسل إليه أحداث التحويل إلا بعد موافقتك الصريحة عبر خيار «قبول»؛ يمكنك رفضه أو تغيير اختيارك من «إعدادات ملفات الارتباط» في التذييل. عند الموافقة فقط، قد نرسل إلى Meta أحداثًا مرتبطة بالزيارة أو التواصل، مع معرّفات ومعلومات اتصال مجزأة تشفيريًا لأغراض قياس الإعلانات. نحتفظ بأحداث التحليلات الخام لمدة 90 يومًا ثم نحذفها، ونبقي ملخصات إحصائية يومية. تُستخدم بيانات نموذج الطلب للرد عليك ومتابعة طلبك، وقد تُرسل تفاصيله إلى بريد تنبيهات المالك إذا فُعّلت هذه الميزة. لا ترسل كلمات مرور أو بيانات دفع عبر النموذج. راجع واعتمد هذه المسودة بما يتوافق مع القوانين المعمول بها قبل النشر النهائي.$$::text),
  true
)
WHERE "seed_key" = 'privacy:privacy_draft'
  AND "content"->>'body' = $$هذه مسودة أولية وليست سياسة قانونية نهائية. عند إرسال نموذج التواصل، تُستخدم المعلومات التي تدخلها للرد على طلبك ومناقشة احتياج متجرك. لا ترسل كلمات مرور أو بيانات دفع عبر النموذج. قبل النشر، راجع طرق التحليل والتتبع المستخدمة فعليًا، ومزودي الخدمات، وفترات الاحتفاظ بالبيانات، وحقوق أصحاب البيانات، ووسائل التواصل الخاصة بطلبات الخصوصية. يلزم اعتماد النص النهائي بما يتوافق مع القوانين المعمول بها.$$;--> statement-breakpoint
UPDATE "sections"
SET "content" = jsonb_set(
  "content",
  '{body}',
  to_jsonb($$This editable draft is not final legal advice. We use first-party analytics to measure page visits and site interactions; these analytics do not rely on cookies or third-party trackers. The Meta Pixel is not loaded and conversion events are not sent to Meta unless you explicitly choose Accept. You can reject it or change your choice using Cookie settings in the footer. Only after consent, we may send Meta visit or contact events with cryptographically hashed identifiers and contact details to measure advertising. Raw analytics events are kept for 90 days and then deleted; daily statistical summaries remain. Information submitted through the quote form is used to respond and manage your request, and may be sent to the owner's lead-alert email if that feature is enabled. Do not submit passwords or payment details through the form. Review and approve this draft for applicable laws before final publication.$$::text),
  true
)
WHERE "seed_key" = 'en:privacy:privacy_draft'
  AND "content"->>'body' = $$This is an initial draft, not a final legal policy. Information submitted through the contact form is used to respond to your request and discuss your store needs. Do not submit passwords or payment details through the form. Before publication, review the analytics and tracking actually in use, service providers, data retention periods, data-subject rights, and privacy contact channels. The final text should be approved for the laws that apply.$$;