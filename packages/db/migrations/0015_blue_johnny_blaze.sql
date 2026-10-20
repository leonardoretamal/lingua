ALTER TYPE "public"."tipo_ejercicio" ADD VALUE 'highlighter';--> statement-breakpoint
ALTER TYPE "public"."tipo_ejercicio" ADD VALUE 'true-false';--> statement-breakpoint
CREATE TABLE "progreso_idempotencia" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"clave" text NOT NULL,
	"respuesta" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "progreso_idempotencia_clave_unique" UNIQUE("clave")
);
--> statement-breakpoint
ALTER TABLE "user_xp" ADD COLUMN "dias_estudio" text DEFAULT '1,2,3,4,5,6,7' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_xp" ADD COLUMN "minutos_sesion" integer DEFAULT 10 NOT NULL;--> statement-breakpoint
ALTER TABLE "progreso_idempotencia" ADD CONSTRAINT "progreso_idempotencia_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;