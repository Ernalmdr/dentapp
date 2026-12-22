ALTER TABLE "appointments" ADD COLUMN "dentist_id" text;--> statement-breakpoint
ALTER TABLE "member" ADD COLUMN "is_dentist" boolean;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_dentist_id_user_id_fk" FOREIGN KEY ("dentist_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "appointments_clinic_dentist_idx" ON "appointments" USING btree ("clinic_id","dentist_id","starts_at");--> statement-breakpoint
-- Link existing appointments to the clinic member whose name they carry.
UPDATE "appointments" a SET "dentist_id" = m."user_id"
FROM "member" m JOIN "user" u ON u."id" = m."user_id"
WHERE m."organization_id" = a."clinic_id" AND u."name" = a."dentist" AND a."dentist_id" IS NULL;
