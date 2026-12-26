CREATE TABLE "sms_accounts" (
	"clinic_id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password_encrypted" text NOT NULL,
	"header" text NOT NULL,
	"last_run_at" timestamp with time zone,
	"last_sent_count" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"connected_by" text,
	"connected_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "appointments" ADD COLUMN "sms_reminder_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sms_accounts" ADD CONSTRAINT "sms_accounts_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sms_accounts" ADD CONSTRAINT "sms_accounts_connected_by_user_id_fk" FOREIGN KEY ("connected_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;