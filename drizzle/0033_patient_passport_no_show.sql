ALTER TYPE "public"."appointment_status" ADD VALUE IF NOT EXISTS 'Gelmedi' BEFORE 'İptal';--> statement-breakpoint
ALTER TABLE "patients" ALTER COLUMN "tc_no" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "passport_no" text;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "patients_clinic_passport_no_idx" ON "patients" USING btree ("clinic_id","passport_no");