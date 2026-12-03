CREATE TABLE "call_history" (
	"id" text PRIMARY KEY,
	"lead_id" text NOT NULL,
	"operator_id" text NOT NULL,
	"call_status" text NOT NULL,
	"call_notes" text,
	"call_duration" integer,
	"called_at" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "follow_ups" (
	"id" text PRIMARY KEY,
	"lead_id" text NOT NULL,
	"assigned_to" text NOT NULL,
	"follow_up_date" text NOT NULL,
	"follow_up_time" text,
	"notes" text,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lead_assignments" (
	"id" text PRIMARY KEY,
	"lead_id" text NOT NULL,
	"operator_id" text NOT NULL,
	"assigned_by" text NOT NULL,
	"assigned_at" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lead_status_history" (
	"id" text PRIMARY KEY,
	"lead_id" text NOT NULL,
	"previous_status" text NOT NULL,
	"new_status" text NOT NULL,
	"changed_by" text NOT NULL,
	"change_reason" text,
	"changed_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" text PRIMARY KEY,
	"business_name" text NOT NULL,
	"business_category" text NOT NULL,
	"owner_name" text,
	"phone" text NOT NULL,
	"alternate_phone" text,
	"city" text NOT NULL,
	"address" text,
	"google_maps_url" text,
	"website_url" text,
	"website_status" text DEFAULT 'NOT_SEARCHED' NOT NULL,
	"instagram_url" text,
	"facebook_url" text,
	"lead_status" text DEFAULT 'NEW' NOT NULL,
	"priority" text DEFAULT 'MEDIUM' NOT NULL,
	"notes" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "login_attempts" (
	"id" text PRIMARY KEY,
	"key" text NOT NULL UNIQUE,
	"attempts" integer DEFAULT 0 NOT NULL,
	"locked_until" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "online_presence_reviews" (
	"id" text PRIMARY KEY,
	"lead_id" text NOT NULL,
	"google_maps_url" text,
	"website_presence" text NOT NULL,
	"business_profile_status" text NOT NULL,
	"review_notes" text,
	"reviewed_by" text,
	"submitted_by" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"token_hash" text NOT NULL UNIQUE,
	"expires_at" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "social_reviews" (
	"id" text PRIMARY KEY,
	"lead_id" text NOT NULL,
	"platform" text NOT NULL,
	"submitted_url" text,
	"verification_status" text DEFAULT 'PENDING' NOT NULL,
	"review_notes" text,
	"reviewed_by" text,
	"submitted_by" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"phone" text,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'OPERATOR' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "call_history_lead_idx" ON "call_history" ("lead_id","called_at");--> statement-breakpoint
CREATE INDEX "call_history_operator_idx" ON "call_history" ("operator_id","called_at");--> statement-breakpoint
CREATE INDEX "follow_ups_assigned_date_idx" ON "follow_ups" ("assigned_to","follow_up_date","status");--> statement-breakpoint
CREATE INDEX "follow_ups_lead_idx" ON "follow_ups" ("lead_id");--> statement-breakpoint
CREATE INDEX "lead_assignments_lead_active_idx" ON "lead_assignments" ("lead_id","is_active");--> statement-breakpoint
CREATE INDEX "lead_assignments_operator_active_idx" ON "lead_assignments" ("operator_id","is_active");--> statement-breakpoint
CREATE INDEX "lead_status_history_lead_idx" ON "lead_status_history" ("lead_id");--> statement-breakpoint
CREATE INDEX "leads_phone_idx" ON "leads" ("phone");--> statement-breakpoint
CREATE INDEX "leads_status_idx" ON "leads" ("lead_status");--> statement-breakpoint
CREATE INDEX "leads_city_idx" ON "leads" ("city");--> statement-breakpoint
CREATE INDEX "online_presence_reviews_lead_idx" ON "online_presence_reviews" ("lead_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_token_hash_idx" ON "sessions" ("token_hash");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" ("user_id");--> statement-breakpoint
CREATE INDEX "social_reviews_lead_idx" ON "social_reviews" ("lead_id","platform");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "users" ("email");--> statement-breakpoint
CREATE INDEX "users_role_active_idx" ON "users" ("role","is_active");--> statement-breakpoint
ALTER TABLE "call_history" ADD CONSTRAINT "call_history_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "call_history" ADD CONSTRAINT "call_history_operator_id_users_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "follow_ups" ADD CONSTRAINT "follow_ups_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "follow_ups" ADD CONSTRAINT "follow_ups_assigned_to_users_id_fkey" FOREIGN KEY ("assigned_to") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "lead_assignments" ADD CONSTRAINT "lead_assignments_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "lead_assignments" ADD CONSTRAINT "lead_assignments_operator_id_users_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "lead_assignments" ADD CONSTRAINT "lead_assignments_assigned_by_users_id_fkey" FOREIGN KEY ("assigned_by") REFERENCES "users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "lead_status_history" ADD CONSTRAINT "lead_status_history_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "lead_status_history" ADD CONSTRAINT "lead_status_history_changed_by_users_id_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "online_presence_reviews" ADD CONSTRAINT "online_presence_reviews_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "online_presence_reviews" ADD CONSTRAINT "online_presence_reviews_reviewed_by_users_id_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "online_presence_reviews" ADD CONSTRAINT "online_presence_reviews_submitted_by_users_id_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "social_reviews" ADD CONSTRAINT "social_reviews_lead_id_leads_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "social_reviews" ADD CONSTRAINT "social_reviews_reviewed_by_users_id_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "social_reviews" ADD CONSTRAINT "social_reviews_submitted_by_users_id_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users"("id") ON DELETE RESTRICT;