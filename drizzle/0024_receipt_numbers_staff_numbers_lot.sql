ALTER TABLE "payments" ADD COLUMN "number" text;--> statement-breakpoint
ALTER TABLE "stock_items" ADD COLUMN "lot_no" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "diploma_no" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "registration_no" text;--> statement-breakpoint
CREATE UNIQUE INDEX "payments_clinic_number_idx" ON "payments" USING btree ("clinic_id","number");--> statement-breakpoint
-- Number the payments recorded so far, per clinic and payment year, in the order they were taken.
UPDATE "payments" p SET "number" = 'TM-' || n.year || '-' || lpad(n.seq::text, greatest(4, length(n.seq::text)), '0')
FROM (
  SELECT "id", extract(year FROM "paid_at")::int AS year,
    row_number() OVER (PARTITION BY "clinic_id", extract(year FROM "paid_at") ORDER BY "paid_at", "created_at", "id") AS seq
  FROM "payments"
) n
WHERE n."id" = p."id";--> statement-breakpoint
INSERT INTO "document_counters" ("clinic_id", "prefix", "year", "last")
SELECT "clinic_id", 'TM', extract(year FROM "paid_at")::int, count(*)::int FROM "payments" GROUP BY 1, 3;
