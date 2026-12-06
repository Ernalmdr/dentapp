CREATE TYPE "public"."consent_status" AS ENUM('Bekliyor', 'İmzalandı', 'İptal Edildi');--> statement-breakpoint
CREATE TYPE "public"."contract_status" AS ENUM('Onay Bekliyor', 'Yürürlükte', 'Tamamlandı', 'Feshedildi');--> statement-breakpoint
CREATE TABLE "consent_forms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"number" text NOT NULL,
	"treatment_type" text NOT NULL,
	"treatment_category" text NOT NULL,
	"risk_level" text NOT NULL,
	"dentist_id" text,
	"status" "consent_status" DEFAULT 'Bekliyor' NOT NULL,
	"signature_type" text,
	"signed_at" timestamp with time zone,
	"notes" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contracts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"number" text NOT NULL,
	"contract_type" text NOT NULL,
	"treatment_scope" text NOT NULL,
	"dentist_id" text,
	"total_kurus" integer DEFAULT 0 NOT NULL,
	"down_payment_kurus" integer DEFAULT 0 NOT NULL,
	"installment_count" integer DEFAULT 1 NOT NULL,
	"warranty_period" text,
	"start_date" date NOT NULL,
	"status" "contract_status" DEFAULT 'Onay Bekliyor' NOT NULL,
	"signed_digitally" boolean DEFAULT false NOT NULL,
	"notes" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "consent_forms" ADD CONSTRAINT "consent_forms_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_forms" ADD CONSTRAINT "consent_forms_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_forms" ADD CONSTRAINT "consent_forms_dentist_id_user_id_fk" FOREIGN KEY ("dentist_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_forms" ADD CONSTRAINT "consent_forms_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_dentist_id_user_id_fk" FOREIGN KEY ("dentist_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "consent_forms_clinic_number_idx" ON "consent_forms" USING btree ("clinic_id","number");--> statement-breakpoint
CREATE INDEX "consent_forms_patient_idx" ON "consent_forms" USING btree ("clinic_id","patient_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contracts_clinic_number_idx" ON "contracts" USING btree ("clinic_id","number");--> statement-breakpoint
CREATE INDEX "contracts_patient_idx" ON "contracts" USING btree ("clinic_id","patient_id");