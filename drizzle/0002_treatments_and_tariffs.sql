CREATE TYPE "public"."tariff_status" AS ENUM('Aktif', 'Pasif');--> statement-breakpoint
CREATE TABLE "tariffs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"name" text NOT NULL,
	"status" "tariff_status" DEFAULT 'Aktif' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "treatment_prices" (
	"tariff_id" uuid NOT NULL,
	"treatment_id" uuid NOT NULL,
	"price_kurus" integer NOT NULL,
	CONSTRAINT "treatment_prices_tariff_id_treatment_id_pk" PRIMARY KEY("tariff_id","treatment_id")
);
--> statement-breakpoint
CREATE TABLE "treatments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"tdb_code" text NOT NULL,
	"price_kurus" integer NOT NULL,
	"currency" text DEFAULT 'TRY' NOT NULL,
	"vat_percent" integer DEFAULT 10 NOT NULL,
	"duration_minutes" integer DEFAULT 30 NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tariffs" ADD CONSTRAINT "tariffs_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treatment_prices" ADD CONSTRAINT "treatment_prices_tariff_id_tariffs_id_fk" FOREIGN KEY ("tariff_id") REFERENCES "public"."tariffs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treatment_prices" ADD CONSTRAINT "treatment_prices_treatment_id_treatments_id_fk" FOREIGN KEY ("treatment_id") REFERENCES "public"."treatments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treatments" ADD CONSTRAINT "treatments_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tariffs_clinic_name_idx" ON "tariffs" USING btree ("clinic_id","name");--> statement-breakpoint
CREATE INDEX "treatments_clinic_category_idx" ON "treatments" USING btree ("clinic_id","category");