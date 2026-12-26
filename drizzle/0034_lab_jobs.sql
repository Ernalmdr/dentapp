CREATE TABLE "lab_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"dentist_id" text,
	"description" text NOT NULL,
	"fee_kurus" integer,
	"expense_id" uuid,
	"notes" text,
	"completed_on" date,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lab_shipments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"job_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"stage" text NOT NULL,
	"sent_on" date NOT NULL,
	"due_on" date NOT NULL,
	"received_on" date
);
--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_dentist_id_user_id_fk" FOREIGN KEY ("dentist_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_expense_id_expenses_id_fk" FOREIGN KEY ("expense_id") REFERENCES "public"."expenses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_shipments" ADD CONSTRAINT "lab_shipments_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_shipments" ADD CONSTRAINT "lab_shipments_job_id_lab_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."lab_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lab_jobs_clinic_idx" ON "lab_jobs" USING btree ("clinic_id","completed_on");--> statement-breakpoint
CREATE INDEX "lab_jobs_patient_idx" ON "lab_jobs" USING btree ("clinic_id","patient_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lab_shipments_job_seq_idx" ON "lab_shipments" USING btree ("job_id","seq");--> statement-breakpoint
CREATE UNIQUE INDEX "lab_shipments_one_out_idx" ON "lab_shipments" USING btree ("job_id") WHERE received_on is null;