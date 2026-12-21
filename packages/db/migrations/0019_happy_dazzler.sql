ALTER TABLE "chat_conversations" ADD COLUMN "resumen_hasta" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "clave_idempotencia" text;