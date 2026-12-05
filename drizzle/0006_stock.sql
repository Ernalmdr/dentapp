CREATE TYPE "public"."stock_movement_type" AS ENUM('Giriş', 'Çıkış', 'Düzeltme');--> statement-breakpoint
CREATE TABLE "stock_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"barcode" text,
	"brand" text,
	"tracking_type" text DEFAULT 'Normal' NOT NULL,
	"item_type" text DEFAULT 'Sarf Malzeme' NOT NULL,
	"consumption_type" text DEFAULT 'Normal' NOT NULL,
	"quantity" numeric(12, 2) DEFAULT 0 NOT NULL,
	"unit" text NOT NULL,
	"min_threshold" numeric(12, 2) DEFAULT 0 NOT NULL,
	"purchase_price_kurus" integer DEFAULT 0 NOT NULL,
	"vat_percent" integer DEFAULT 10 NOT NULL,
	"currency" text DEFAULT 'TRY' NOT NULL,
	"usage_unit" text,
	"usage_price_kurus" integer,
	"supplier_id" uuid,
	"shelf_location" text,
	"expiry_date" date,
	"alt_barcode" text,
	"notes" text,
	"unit_conversions" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"item_id" uuid NOT NULL,
	"type" "stock_movement_type" NOT NULL,
	"delta" numeric(12, 2) NOT NULL,
	"quantity_after" numeric(12, 2) NOT NULL,
	"note" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "stock_items" ADD CONSTRAINT "stock_items_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_items" ADD CONSTRAINT "stock_items_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_item_id_stock_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."stock_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "stock_items_clinic_idx" ON "stock_items" USING btree ("clinic_id");--> statement-breakpoint
CREATE UNIQUE INDEX "stock_items_clinic_barcode_idx" ON "stock_items" USING btree ("clinic_id","barcode");--> statement-breakpoint
CREATE INDEX "stock_movements_item_idx" ON "stock_movements" USING btree ("item_id","created_at");