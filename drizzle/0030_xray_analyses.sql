CREATE TABLE "xray_analyses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"image_id" uuid NOT NULL,
	"model" text NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "xray_findings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"analysis_id" uuid NOT NULL,
	"type" text NOT NULL,
	"model_tooth_no" integer,
	"box" jsonb NOT NULL,
	"confidence" real NOT NULL,
	"decision" text,
	"tooth_no" integer,
	"charted_ids" uuid[] DEFAULT '{}' NOT NULL,
	"decided_by" text,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "xray_analyses" ADD CONSTRAINT "xray_analyses_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xray_analyses" ADD CONSTRAINT "xray_analyses_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xray_analyses" ADD CONSTRAINT "xray_analyses_image_id_patient_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."patient_images"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xray_analyses" ADD CONSTRAINT "xray_analyses_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xray_findings" ADD CONSTRAINT "xray_findings_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xray_findings" ADD CONSTRAINT "xray_findings_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xray_findings" ADD CONSTRAINT "xray_findings_analysis_id_xray_analyses_id_fk" FOREIGN KEY ("analysis_id") REFERENCES "public"."xray_analyses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xray_findings" ADD CONSTRAINT "xray_findings_decided_by_user_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "xray_analyses_image_idx" ON "xray_analyses" USING btree ("image_id","model");--> statement-breakpoint
CREATE INDEX "xray_analyses_patient_idx" ON "xray_analyses" USING btree ("clinic_id","patient_id");--> statement-breakpoint
CREATE INDEX "xray_findings_analysis_idx" ON "xray_findings" USING btree ("analysis_id");--> statement-breakpoint
CREATE INDEX "xray_findings_patient_idx" ON "xray_findings" USING btree ("clinic_id","patient_id");