CREATE TABLE "ai_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cache_key" text NOT NULL,
	"endpoint" text NOT NULL,
	"provider" "proveedor_ia" NOT NULL,
	"is_fallback" boolean DEFAULT false NOT NULL,
	"fallback_reason" text,
	"response" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_cache_cache_key_unique" UNIQUE("cache_key")
);
--> statement-breakpoint
CREATE INDEX "ai_cache_expires_at_idx" ON "ai_cache" USING btree ("expires_at");