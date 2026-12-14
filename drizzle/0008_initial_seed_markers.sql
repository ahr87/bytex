CREATE TABLE "initial_seed_markers" (
	"seed_key" text PRIMARY KEY NOT NULL,
	"seeded_at" timestamp with time zone DEFAULT now() NOT NULL
);
