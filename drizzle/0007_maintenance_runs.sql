CREATE TABLE "maintenance_runs" (
	"job_name" text PRIMARY KEY NOT NULL,
	"last_run_date" date NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
