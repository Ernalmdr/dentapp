CREATE TABLE "patient_health_forms" (
	"patient_id" uuid PRIMARY KEY NOT NULL,
	"clinic_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"answers" jsonb,
	"submitted_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "patient_health_forms_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "anamnesis_history" ADD COLUMN "from_patient_form" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "patient_health_forms" ADD CONSTRAINT "patient_health_forms_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_health_forms" ADD CONSTRAINT "patient_health_forms_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_health_forms" ADD CONSTRAINT "patient_health_forms_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;