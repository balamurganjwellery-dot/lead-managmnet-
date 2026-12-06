CREATE TABLE "campaigns" (
	"id" text PRIMARY KEY,
	"campaign_name" text NOT NULL,
	"category" text NOT NULL,
	"location" text NOT NULL,
	"state" text,
	"keywords" text,
	"target_count" integer DEFAULT 50 NOT NULL,
	"status" text DEFAULT 'QUEUED' NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scraper_workers" (
	"id" text PRIMARY KEY,
	"worker_name" text NOT NULL,
	"status" text DEFAULT 'ONLINE' NOT NULL,
	"last_heartbeat_at" text NOT NULL,
	"capabilities" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scraping_jobs" (
	"id" text PRIMARY KEY,
	"campaign_id" text NOT NULL,
	"status" text DEFAULT 'QUEUED' NOT NULL,
	"total_found" integer DEFAULT 0 NOT NULL,
	"total_processed" integer DEFAULT 0 NOT NULL,
	"failed_count" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"error_logs" text,
	"manual_maps_url" text,
	"started_at" text,
	"completed_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "state" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "rating" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "review_count" integer;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "website_http_status" integer;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "website_title" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "website_meta_description" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "opportunity_reason" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "suggested_message" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "source_url" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "scraping_status" text DEFAULT 'MANUAL';--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "campaign_id" text;--> statement-breakpoint
CREATE INDEX "campaigns_status_idx" ON "campaigns" ("status");--> statement-breakpoint
CREATE INDEX "campaigns_location_category_idx" ON "campaigns" ("location","category");--> statement-breakpoint
CREATE INDEX "leads_campaign_idx" ON "leads" ("campaign_id");--> statement-breakpoint
CREATE INDEX "scraping_jobs_campaign_idx" ON "scraping_jobs" ("campaign_id");--> statement-breakpoint
CREATE INDEX "scraping_jobs_status_idx" ON "scraping_jobs" ("status");--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "scraping_jobs" ADD CONSTRAINT "scraping_jobs_campaign_id_campaigns_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE;