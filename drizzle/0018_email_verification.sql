ALTER TABLE "user" ADD COLUMN "pending_clinic_name" text;--> statement-breakpoint
-- E-mail verification becomes mandatory. Accounts opened before it (first owner, invited staff, demo) count as verified.
UPDATE "user" SET "email_verified" = true WHERE "email_verified" = false;
