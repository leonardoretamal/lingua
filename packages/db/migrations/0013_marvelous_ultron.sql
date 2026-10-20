ALTER TABLE "lessons" ADD COLUMN "intencion" text DEFAULT 'vocabulario' NOT NULL;--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "duracion_minutos" integer DEFAULT 5 NOT NULL;