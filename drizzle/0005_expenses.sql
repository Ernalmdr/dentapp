CREATE TYPE "public"."expense_status" AS ENUM('Ödendi', 'Bekliyor', 'Taksitli', 'İptal');--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"supplier_id" uuid NOT NULL,
	"category" text NOT NULL,
	"invoice_no" text,
	"expense_date" date NOT NULL,
	"amount_kurus" integer NOT NULL,
	"vat_percent" integer DEFAULT 20 NOT NULL,
	"account_type" text,
	"currency" text DEFAULT 'TRY' NOT NULL,
	"method" "payment_method" NOT NULL,
	"status" "expense_status" DEFAULT 'Ödendi' NOT NULL,
	"notes" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"name" text NOT NULL,
	"tax_office" text,
	"tax_number" text,
	"contact_person" text,
	"phone" text,
	"landline_phone" text,
	"email" text,
	"country" text,
	"city" text,
	"district" text,
	"postal_code" text,
	"address" text,
	"working_conditions" text,
	"sales_rep" text,
	"sales_rep_phone" text,
	"sales_rep_email" text,
	"technician" text,
	"technician_phone" text,
	"technician_email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "expenses_clinic_date_idx" ON "expenses" USING btree ("clinic_id","expense_date");--> statement-breakpoint
CREATE UNIQUE INDEX "suppliers_clinic_name_idx" ON "suppliers" USING btree ("clinic_id","name");