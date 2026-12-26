ALTER TYPE "public"."appointment_status" ADD VALUE 'Gelmedi' BEFORE 'İptal';--> statement-breakpoint
ALTER TABLE "patients" ALTER COLUMN "tc_no" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN "passport_no" text;--> statement-breakpoint
CREATE UNIQUE INDEX "patients_clinic_passport_no_idx" ON "patients" USING btree ("clinic_id","passport_no");