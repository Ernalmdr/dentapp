CREATE TABLE "anamnesis_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"sections" text[] NOT NULL,
	"answers" jsonb NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "patient_anamnesis" ADD COLUMN "answers" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "anamnesis_history" ADD CONSTRAINT "anamnesis_history_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anamnesis_history" ADD CONSTRAINT "anamnesis_history_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anamnesis_history" ADD CONSTRAINT "anamnesis_history_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "anamnesis_history_patient_idx" ON "anamnesis_history" USING btree ("clinic_id","patient_id","created_at");--> statement-breakpoint
-- Existing records move into "answers". The old form only had ticks, so an unticked box stays unanswered, not "no".
-- The old columns are kept (unused) as a safety copy; dropping them is noted in docs/ertelenen-kararlar.md.
UPDATE "patient_anamnesis" a SET "answers" = jsonb_build_object(
	'allergies', jsonb_build_object(
		'answer', CASE WHEN cardinality(a."allergies") > 0 THEN 'yes' END,
		'items', COALESCE((
			SELECT jsonb_agg(jsonb_build_object(
				'kind', CASE k WHEN 'localAnesthesia' THEN 'anesthetic' WHEN 'aspirin' THEN 'painkiller' WHEN 'penicillin' THEN 'penicillin' WHEN 'latex' THEN 'latex' ELSE 'other' END,
				'name', '', 'reaction', '', 'severity', NULL, 'note', ''))
			FROM unnest(a."allergies") k), '[]'::jsonb)),
	'medications', jsonb_build_object(
		'answer', CASE WHEN COALESCE(trim(a."medications"), '') <> '' THEN 'yes' END,
		'items', CASE WHEN COALESCE(trim(a."medications"), '') <> ''
			THEN jsonb_build_array(jsonb_build_object('name', trim(left(trim(a."medications"), 200)), 'dose', '', 'frequency', ''))
			ELSE '[]'::jsonb END,
		'bloodThinner', jsonb_build_object('answer', CASE WHEN a."blood_thinner" THEN 'yes' END, 'name', '', 'note', '')),
	'diseases', (
		SELECT jsonb_object_agg(k, jsonb_build_object('answer', CASE WHEN k = ANY (a."diseases") THEN 'yes' END, 'detail', ''))
		FROM unnest(ARRAY['diabetes', 'hypertension', 'heartDisease', 'bleedingDisorder', 'asthma', 'hepatitis', 'epilepsy', 'chronic']) k),
	'women', jsonb_build_object(
		'pregnant', CASE WHEN a."pregnant" THEN 'yes' END, 'week', '', 'breastfeeding', NULL,
		'note', CASE WHEN a."pregnant" THEN 'Eski formda "Hamilelik / Emzirme Döneminde" işaretliydi.' ELSE '' END),
	'note', jsonb_build_object(
		'doctor', COALESCE(trim(a."notes"), ''),
		'extra', CASE WHEN length(trim(a."medications")) > 200 THEN trim(a."medications") ELSE '' END,
		'precautions', ''));--> statement-breakpoint
INSERT INTO "anamnesis_history" ("clinic_id", "patient_id", "sections", "answers", "created_by", "created_at")
SELECT "clinic_id", "patient_id", ARRAY['allergies', 'medications', 'diseases', 'women', 'note'], "answers", "updated_by", "updated_at" FROM "patient_anamnesis";
