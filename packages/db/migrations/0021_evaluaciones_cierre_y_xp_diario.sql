CREATE TABLE "lesson_evaluations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"lesson_slug" text NOT NULL,
	"modo" text NOT NULL,
	"puntaje" integer NOT NULL,
	"used_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "practice_days" ADD COLUMN "xp_ganado" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "lesson_evaluations" ADD CONSTRAINT "lesson_evaluations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lesson_evaluations_user_lesson_idx" ON "lesson_evaluations" USING btree ("user_id","lesson_slug");--> statement-breakpoint
CREATE INDEX "lesson_evaluations_user_expira_idx" ON "lesson_evaluations" USING btree ("user_id","expires_at");