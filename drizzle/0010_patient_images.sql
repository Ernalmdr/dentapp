CREATE TABLE "patient_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"type" text NOT NULL,
	"taken_at" date NOT NULL,
	"dentist_id" text,
	"region" text,
	"notes" text,
	"pathname" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "patient_images_pathname_unique" UNIQUE("pathname")
);
--> statement-breakpoint
ALTER TABLE "patient_images" ADD CONSTRAINT "patient_images_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_images" ADD CONSTRAINT "patient_images_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_images" ADD CONSTRAINT "patient_images_dentist_id_user_id_fk" FOREIGN KEY ("dentist_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_images" ADD CONSTRAINT "patient_images_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "patient_images_clinic_idx" ON "patient_images" USING btree ("clinic_id","taken_at");--> statement-breakpoint
CREATE INDEX "patient_images_patient_idx" ON "patient_images" USING btree ("clinic_id","patient_id");