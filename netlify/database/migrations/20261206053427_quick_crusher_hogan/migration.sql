CREATE TABLE "otp_verifications" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"purpose" text NOT NULL,
	"otp_hash" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"expires_at" text NOT NULL,
	"verified_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trusted_devices" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"device_token_hash" text NOT NULL UNIQUE,
	"device_label" text,
	"last_seen_at" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "operator_code" text;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_operator_code_key" UNIQUE("operator_code");--> statement-breakpoint
CREATE INDEX "otp_verifications_user_idx" ON "otp_verifications" ("user_id","purpose");--> statement-breakpoint
CREATE UNIQUE INDEX "trusted_devices_hash_idx" ON "trusted_devices" ("device_token_hash");--> statement-breakpoint
CREATE INDEX "trusted_devices_user_idx" ON "trusted_devices" ("user_id");--> statement-breakpoint
ALTER TABLE "otp_verifications" ADD CONSTRAINT "otp_verifications_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "trusted_devices" ADD CONSTRAINT "trusted_devices_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;