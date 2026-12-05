ALTER TABLE "invoices" ADD COLUMN "invoice_type" text;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "buyer_name" text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE "invoices" ALTER COLUMN "buyer_name" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "buyer_address" text;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "buyer_city" text;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "buyer_district" text;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "buyer_country" text;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "buyer_tax_office" text;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "buyer_tax_no" text;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "buyer_email" text;