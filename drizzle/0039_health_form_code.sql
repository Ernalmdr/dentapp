ALTER TABLE "patient_health_forms" ADD COLUMN "code_hash" text;--> statement-breakpoint
ALTER TABLE "patient_health_forms" ADD COLUMN "code_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "patient_health_forms" ADD COLUMN "code_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "patient_health_forms" ADD COLUMN "codes_sent" integer DEFAULT 0 NOT NULL;