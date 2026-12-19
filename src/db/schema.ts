import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const sectionTypeEnum = pgEnum("section_type", [
  "hero",
  "story_scroll",
  "problem",
  "features_grid",
  "why_bytex",
  "process_steps",
  "pricing",
  "quote_calculator",
  "portfolio",
  "testimonials",
  "faq",
  "cta_band",
  "rich_text",
  "stats",
  "logos_marquee",
  "benefits_marquee",
  "tech_stack",
  "security",
]);

export const leadStatusEnum = pgEnum("lead_status", [
  "new",
  "contacted",
  "quoted",
  "won",
  "lost",
]);

export const sellerLeadStatusEnum = pgEnum("seller_lead_status", [
  "new",
  "contacted",
  "interviewed",
  "paid",
  "not_interested",
]);

export const eventTypeEnum = pgEnum("event_type", [
  "page_view",
  "cta_click",
  "whatsapp_click",
  "quote_calculator_used",
  "profit_calculator_used",
  "quote_submitted",
  "seller_lead_submitted",
  "language_switch",
  "quote_submit",
  "plan_view",
]);

export const adminRoleEnum = pgEnum("admin_role", ["owner", "editor"]);
export const localeEnum = pgEnum("site_locale", ["ar", "en"]);

export const siteSettings = pgTable(
  "site_settings",
  {
    id: smallint("id").primaryKey().default(1),
    siteName: text("site_name").notNull(),
    whatsappNumber: text("whatsapp_number").notNull(),
    email: text("email").notNull(),
    instagramUrl: text("instagram_url").notNull().default(""),
    defaultSeoTitle: text("default_seo_title").notNull(),
    defaultSeoDescription: text("default_seo_description").notNull(),
    defaultSeoTitleEn: text("default_seo_title_en").notNull().default(""),
    defaultSeoDescriptionEn: text("default_seo_description_en")
      .notNull()
      .default(""),
    ogImageUrl: text("og_image_url").notNull().default(""),
    ogImageUrlEn: text("og_image_url_en").notNull().default(""),
    metaPixelId: text("meta_pixel_id"),
    leadAlertEmail: text("lead_alert_email").notNull().default(""),
    ecommerceLicenseNumber: text("ecommerce_license_number")
      .notNull()
      .default(""),
    socialLinks: jsonb("social_links")
      .$type<Record<string, string>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    primaryCtaText: text("primary_cta_text").notNull(),
    primaryCtaTextEn: text("primary_cta_text_en").notNull().default(""),
    maintenanceMode: boolean("maintenance_mode").notNull().default(false),
  },
  (table) => [check("site_settings_singleton_id", sql`${table.id} = 1`)],
);

export const pages = pgTable(
  "pages",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    locale: localeEnum("locale").notNull().default("ar"),
    title: text("title").notNull(),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    ogImageUrl: text("og_image_url"),
    published: boolean("published").notNull().default(false),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("pages_slug_locale_unique").on(table.slug, table.locale),
  ],
);

export const sections = pgTable(
  "sections",
  {
    id: serial("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    seedKey: text("seed_key"),
    type: sectionTypeEnum("type").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    visible: boolean("visible").notNull().default(true),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    content: jsonb("content").notNull().$type<Record<string, unknown>>(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("sections_seed_key_unique").on(table.seedKey)],
);

export const plans = pgTable(
  "plans",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    nameEn: text("name_en").notNull().default(""),
    slug: text("slug").notNull(),
    setupPriceIqd: integer("setup_price_iqd").notNull(),
    monthlyPriceIqd: integer("monthly_price_iqd").notNull(),
    annualPriceIqd: integer("annual_price_iqd").notNull(),
    badge: text("badge"),
    badgeEn: text("badge_en"),
    features: text("features")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    featuresEn: text("features_en")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    highlighted: boolean("highlighted").notNull().default(false),
    visible: boolean("visible").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [uniqueIndex("plans_slug_unique").on(table.slug)],
);

export const addons = pgTable(
  "addons",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    nameEn: text("name_en").notNull().default(""),
    priceIqd: integer("price_iqd").notNull(),
    unit: text("unit").notNull().default(""),
    unitEn: text("unit_en").notNull().default(""),
    visible: boolean("visible").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [uniqueIndex("addons_name_unique").on(table.name)],
);

export const faqs = pgTable(
  "faqs",
  {
    id: serial("id").primaryKey(),
    locale: localeEnum("locale").notNull().default("ar"),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    visible: boolean("visible").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("faqs_question_locale_unique").on(table.question, table.locale),
  ],
);

export const portfolioItems = pgTable(
  "portfolio_items",
  {
    id: serial("id").primaryKey(),
    locale: localeEnum("locale").notNull().default("ar"),
    seedKey: text("seed_key"),
    title: text("title").notNull(),
    category: text("category").notNull(),
    coverImageUrl: text("cover_image_url").notNull(),
    gallery: text("gallery")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    url: text("url"),
    isDemo: boolean("is_demo").notNull().default(false),
    visible: boolean("visible").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("portfolio_items_seed_key_locale_unique").on(
      table.seedKey,
      table.locale,
    ),
  ],
);

export const testimonials = pgTable("testimonials", {
  id: serial("id").primaryKey(),
  locale: localeEnum("locale").notNull().default("ar"),
  name: text("name").notNull(),
  business: text("business").notNull(),
  quote: text("quote").notNull(),
  avatarUrl: text("avatar_url").notNull().default(""),
  visible: boolean("visible").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  altAr: text("alt_ar").notNull(),
  altEn: text("alt_en").notNull().default(""),
  objectKey: text("object_key"),
  width: integer("width"),
  height: integer("height"),
  mime: text("mime").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  name: text("name").notNull(),
  businessType: text("business_type").notNull(),
  phone: text("phone").notNull(),
  productsCount: integer("products_count").notNull().default(0),
  currentChannel: text("current_channel").notNull().default(""),
  desiredDate: date("desired_date"),
  planSlug: text("plan_slug"),
  estimatedTotalIqd: integer("estimated_total_iqd"),
  sourcePage: text("source_page"),
  utm: jsonb("utm").$type<Record<string, string> | null>(),
  status: leadStatusEnum("status").notNull().default("new"),
  notes: text("notes").notNull().default(""),
});

export const sellerLeads = pgTable(
  "seller_leads",
  {
    id: serial("id").primaryKey(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    page: text("page").notNull(),
    ordersRange: text("orders_range").notNull(),
    mainPain: text("main_pain").notNull(),
    calculatorSnapshot: jsonb("calculator_snapshot")
      .$type<{
        inputs: Record<string, number | string | boolean>;
        results: Record<string, number>;
      }>()
      .notNull(),
    utmSource: text("utm_source"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    status: sellerLeadStatusEnum("status").notNull().default("new"),
    notes: text("notes").notNull().default(""),
  },
  (table) => [
    index("seller_leads_created_at_idx").on(table.createdAt),
    index("seller_leads_status_created_at_idx").on(table.status, table.createdAt),
  ],
);

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    eventId: uuid("event_id").notNull().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    type: eventTypeEnum("type").notNull(),
    path: text("path").notNull(),
    locale: localeEnum("locale").notNull().default("ar"),
    referrer: text("referrer"),
    utm: jsonb("utm").$type<Record<string, string> | null>(),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    deviceClass: text("device_class"),
    country: text("country"),
    visitorHash: text("visitor_hash"),
    sectionId: integer("section_id"),
    consented: boolean("consented").notNull().default(false),
    sessionId: text("session_id").notNull(),
  },
  (table) => [
    uniqueIndex("events_event_id_unique").on(table.eventId),
    index("events_created_at_idx").on(table.createdAt),
    index("events_visitor_hash_created_idx").on(
      table.createdAt,
      table.visitorHash,
    ),
  ],
);

export const dailyStats = pgTable(
  "daily_stats",
  {
    id: serial("id").primaryKey(),
    day: date("day").notNull(),
    dimensionType: text("dimension_type").notNull(),
    dimensionKey: text("dimension_key").notNull(),
    dimensionLabel: text("dimension_label").notNull(),
    visitors: integer("visitors").notNull().default(0),
    whatsappVisitors: integer("whatsapp_visitors").notNull().default(0),
    calculatorVisitors: integer("calculator_visitors").notNull().default(0),
    quoteVisitors: integer("quote_visitors").notNull().default(0),
    pageViews: integer("page_views").notNull().default(0),
    whatsappClicks: integer("whatsapp_clicks").notNull().default(0),
    calculatorUses: integer("calculator_uses").notNull().default(0),
    quoteSubmissions: integer("quote_submissions").notNull().default(0),
    ctaClicks: integer("cta_clicks").notNull().default(0),
    languageSwitches: integer("language_switches").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("daily_stats_day_dimension_unique").on(
      table.day,
      table.dimensionType,
      table.dimensionKey,
    ),
    index("daily_stats_day_idx").on(table.day),
  ],
);

export const maintenanceRuns = pgTable("maintenance_runs", {
  jobName: text("job_name").primaryKey(),
  lastRunDate: date("last_run_date", { mode: "string" }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const initialSeedMarkers = pgTable("initial_seed_markers", {
  seedKey: text("seed_key").primaryKey(),
  seededAt: timestamp("seeded_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const requestRateLimits = pgTable(
  "request_rate_limits",
  {
    windowKey: text("window_key").primaryKey(),
    requestCount: integer("request_count").notNull().default(1),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("request_rate_limits_expires_idx").on(table.expiresAt)],
);

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [uniqueIndex("sessions_token_unique").on(table.token)],
);

export const accounts = pgTable("accounts", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", {
    withTimezone: true,
  }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const twoFactors = pgTable("two_factors", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  verified: boolean("verified").notNull().default(false),
  failedVerificationCount: integer("failed_verification_count")
    .notNull()
    .default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const admins = pgTable("admins", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  role: adminRoleEnum("role").notNull().default("editor"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  adminId: text("admin_id").references(() => users.id, {
    onDelete: "set null",
  }),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id").notNull(),
  diff: jsonb("diff").$type<Record<string, unknown>>(),
});

export const rateLimits = pgTable(
  "rate_limit",
  {
    id: text("id").primaryKey(),
    key: text("key").notNull(),
    count: integer("count").notNull(),
    lastRequest: bigint("last_request", { mode: "number" }).notNull(),
  },
  (table) => [uniqueIndex("rate_limit_key_unique").on(table.key)],
);

export const adminInvites = pgTable(
  "admin_invites",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("admin_invites_token_hash_unique").on(table.tokenHash),
  ],
);

export const adminDrafts = pgTable("admin_drafts", {
  draftKey: text("draft_key").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  locale: localeEnum("locale"),
  operation: text("operation").notNull().default("upsert"),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  updatedBy: text("updated_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sectionRevisions = pgTable("section_revisions", {
  id: serial("id").primaryKey(),
  sectionId: integer("section_id")
    .notNull()
    .references(() => sections.id, { onDelete: "cascade" }),
  snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
  action: text("action").notNull(),
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
