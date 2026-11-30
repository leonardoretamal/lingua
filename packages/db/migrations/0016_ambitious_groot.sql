CREATE TYPE "public"."estado_error_texto" AS ENUM('pendiente', 'resuelto');--> statement-breakpoint
CREATE TYPE "public"."origen_error_texto" AS ENUM('reto');--> statement-breakpoint
CREATE TABLE "free_text_mistakes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"texto" text NOT NULL,
	"grammar_rule_id" uuid,
	"origen" "origen_error_texto" DEFAULT 'reto' NOT NULL,
	"estado" "estado_error_texto" DEFAULT 'pendiente' NOT NULL,
	"veces" integer DEFAULT 1 NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "free_text_mistakes_user_texto_unique" UNIQUE("user_id","texto")
);
--> statement-breakpoint
ALTER TABLE "free_text_mistakes" ADD CONSTRAINT "free_text_mistakes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "free_text_mistakes" ADD CONSTRAINT "free_text_mistakes_grammar_rule_id_grammar_rules_id_fk" FOREIGN KEY ("grammar_rule_id") REFERENCES "public"."grammar_rules"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "free_text_mistakes_user_estado_idx" ON "free_text_mistakes" USING btree ("user_id","estado");