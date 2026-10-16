CREATE TYPE "public"."estado_error" AS ENUM('pendiente', 'en_aprendizaje', 'resuelto');--> statement-breakpoint
CREATE TYPE "public"."origen_error" AS ENUM('leccion', 'repaso', 'prueba');--> statement-breakpoint
CREATE TABLE "user_mistakes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"lesson_id" uuid,
	"estado" "estado_error" DEFAULT 'pendiente' NOT NULL,
	"origen" "origen_error" NOT NULL,
	"aciertos" integer DEFAULT 0 NOT NULL,
	"intentos" integer DEFAULT 0 NOT NULL,
	"ultimo_diagnostico" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_mistakes_user_exercise_unique" UNIQUE("user_id","exercise_id")
);
--> statement-breakpoint
ALTER TABLE "user_mistakes" ADD CONSTRAINT "user_mistakes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_mistakes" ADD CONSTRAINT "user_mistakes_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_mistakes" ADD CONSTRAINT "user_mistakes_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_mistakes_user_estado_idx" ON "user_mistakes" USING btree ("user_id","estado");