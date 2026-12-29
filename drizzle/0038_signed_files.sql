CREATE TABLE "signed_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"consent_form_id" uuid,
	"contract_id" uuid,
	"pathname" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "signed_files_pathname_unique" UNIQUE("pathname"),
	CONSTRAINT "signed_files_one_document" CHECK (num_nonnulls("signed_files"."consent_form_id", "signed_files"."contract_id") = 1)
);
--> statement-breakpoint
ALTER TABLE "signed_files" ADD CONSTRAINT "signed_files_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signed_files" ADD CONSTRAINT "signed_files_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signed_files" ADD CONSTRAINT "signed_files_consent_form_id_consent_forms_id_fk" FOREIGN KEY ("consent_form_id") REFERENCES "public"."consent_forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signed_files" ADD CONSTRAINT "signed_files_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signed_files" ADD CONSTRAINT "signed_files_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "signed_files_patient_idx" ON "signed_files" USING btree ("clinic_id","patient_id");--> statement-breakpoint
CREATE INDEX "signed_files_consent_idx" ON "signed_files" USING btree ("consent_form_id");--> statement-breakpoint
CREATE INDEX "signed_files_contract_idx" ON "signed_files" USING btree ("contract_id");