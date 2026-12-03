CREATE TABLE "ai_analyses" (
	"id" text PRIMARY KEY,
	"lead_id" text NOT NULL UNIQUE,
	"website_summary" text NOT NULL,
	"instagram_summary" text NOT NULL,
	"google_profile_summary" text NOT NULL,
	"business_overview" text NOT NULL,
	"online_presence" text NOT NULL,
	"possible_improvements" text NOT NULL,
	"services_offered" text NOT NULL,
	"tamil_script" text NOT NULL,
	"english_script" text NOT NULL,
	"questions" text NOT NULL,
	"objections" text NOT NULL,
	"whatsapp_message" text NOT NULL,
	"source_mode" text DEFAULT 'public_rules' NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "ai_analyses_lead_idx" ON "ai_analyses" ("lead_id");--> statement-breakpoint
ALTER TABLE "ai_analyses" ADD CONSTRAINT "ai_analyses_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "ai_analyses" ADD CONSTRAINT "ai_analyses_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;