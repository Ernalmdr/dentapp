CREATE TABLE "invitation" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"email" text NOT NULL,
	"role" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"inviter_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "member" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'hekim' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"logo" text,
	"metadata" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organization_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "patients" DROP CONSTRAINT "patients_hs_no_unique";--> statement-breakpoint
ALTER TABLE "patients" DROP CONSTRAINT "patients_tc_no_unique";--> statement-breakpoint
DROP INDEX "appointments_starts_at_idx";--> statement-breakpoint
DROP INDEX "patients_last_name_idx";--> statement-breakpoint
ALTER TABLE "appointments" ADD COLUMN "clinic_id" text;--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN "clinic_id" text;--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "active_organization_id" text;--> statement-breakpoint
-- Hand-written backfill: existing data moves into one clinic named after the
-- first account's clinic. The first account becomes its owner, the others hekim.
DO $$
DECLARE
  first_user RECORD;
  clinic text := 'clinic_' || replace(gen_random_uuid()::text, '-', '');
BEGIN
  SELECT * INTO first_user FROM "user" ORDER BY created_at LIMIT 1;
  IF first_user IS NULL AND NOT EXISTS (SELECT 1 FROM patients) AND NOT EXISTS (SELECT 1 FROM appointments) THEN
    RETURN;
  END IF;
  INSERT INTO organization (id, name, slug)
  VALUES (clinic, COALESCE(first_user.clinic_name, 'DentaSphere Kliniği'), 'klinik-' || substr(clinic, 8, 6));
  INSERT INTO member (id, organization_id, user_id, role)
  SELECT 'member_' || replace(gen_random_uuid()::text, '-', ''), clinic, u.id,
         CASE WHEN u.id = first_user.id THEN 'owner' ELSE 'hekim' END
  FROM "user" u;
  UPDATE session SET active_organization_id = clinic;
  UPDATE patients SET clinic_id = clinic;
  UPDATE appointments SET clinic_id = clinic;
END $$;--> statement-breakpoint
ALTER TABLE "appointments" ALTER COLUMN "clinic_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "patients" ALTER COLUMN "clinic_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_inviter_id_user_id_fk" FOREIGN KEY ("inviter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "invitation_org_idx" ON "invitation" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "invitation_email_idx" ON "invitation" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "member_org_user_idx" ON "member" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE INDEX "member_user_id_idx" ON "member" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patients" ADD CONSTRAINT "patients_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "appointments_clinic_starts_at_idx" ON "appointments" USING btree ("clinic_id","starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "patients_clinic_hs_no_idx" ON "patients" USING btree ("clinic_id","hs_no");--> statement-breakpoint
CREATE UNIQUE INDEX "patients_clinic_tc_no_idx" ON "patients" USING btree ("clinic_id","tc_no");--> statement-breakpoint
CREATE INDEX "patients_clinic_last_name_idx" ON "patients" USING btree ("clinic_id","last_name");--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "clinic_role";--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "clinic_name";