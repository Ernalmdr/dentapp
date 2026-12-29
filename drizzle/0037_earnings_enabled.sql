-- The Hakediş page is now off by default. Clinics that already entered a rate keep it open.
INSERT INTO "clinic_settings" ("clinic_id", "key", "value")
SELECT DISTINCT "clinic_id", 'earnings', '{"enabled": true}'::jsonb FROM "dentist_rates"
ON CONFLICT ("clinic_id", "key") DO UPDATE SET "value" = "clinic_settings"."value" || excluded."value";
