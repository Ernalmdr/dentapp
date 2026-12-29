ALTER TABLE "patient_health_forms" ADD COLUMN "sms_sent_to" text;--> statement-breakpoint
ALTER TABLE "patient_health_forms" ADD COLUMN "failed_attempts" integer DEFAULT 0 NOT NULL;