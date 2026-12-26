CREATE TABLE "incoming_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"agent_id" uuid NOT NULL,
	"file_name" text NOT NULL,
	"taken_at" date NOT NULL,
	"content_hash" text NOT NULL,
	"pathname" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "incoming_images_pathname_unique" UNIQUE("pathname")
);
--> statement-breakpoint
CREATE TABLE "xray_agents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" text NOT NULL,
	"name" text,
	"code_hash" text,
	"code_expires_at" timestamp with time zone,
	"key_hash" text,
	"last_seen_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "xray_agents_code_hash_unique" UNIQUE("code_hash"),
	CONSTRAINT "xray_agents_key_hash_unique" UNIQUE("key_hash")
);
--> statement-breakpoint
ALTER TABLE "incoming_images" ADD CONSTRAINT "incoming_images_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "incoming_images" ADD CONSTRAINT "incoming_images_agent_id_xray_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."xray_agents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xray_agents" ADD CONSTRAINT "xray_agents_clinic_id_organization_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xray_agents" ADD CONSTRAINT "xray_agents_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "incoming_images_hash_idx" ON "incoming_images" USING btree ("clinic_id","content_hash");--> statement-breakpoint
CREATE INDEX "xray_agents_clinic_idx" ON "xray_agents" USING btree ("clinic_id");