CREATE TYPE "public"."rol_mensaje_chat" AS ENUM('usuario', 'asistente', 'sistema');--> statement-breakpoint
CREATE TABLE "chat_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"titulo" text DEFAULT 'Nueva conversación' NOT NULL,
	"nivel_cefr" "nivel_cefr" NOT NULL,
	"proveedor" "proveedor_ia",
	"esfuerzo" text,
	"resumen" text,
	"ultimo_mensaje_en" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "chat_daily_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"fecha" date NOT NULL,
	"peticiones" integer DEFAULT 0 NOT NULL,
	"tokens_entrada" integer DEFAULT 0 NOT NULL,
	"tokens_salida" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_daily_usage_user_fecha_unique" UNIQUE("user_id","fecha")
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"rol" "rol_mensaje_chat" NOT NULL,
	"contenido" text NOT NULL,
	"partes" jsonb,
	"proveedor" "proveedor_ia",
	"modelo" text,
	"esfuerzo" text,
	"latencia_ms" integer,
	"tokens_entrada" integer,
	"tokens_salida" integer,
	"cache_hit" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"tier" text DEFAULT 'gratuito' NOT NULL,
	"proveedor" "proveedor_ia",
	"esfuerzo" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deep_grammar_practices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"grammar_rule_id" uuid NOT NULL,
	"mejor_puntaje" integer DEFAULT 0 NOT NULL,
	"intentos" integer DEFAULT 0 NOT NULL,
	"xp_otorgado" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deep_grammar_practices_user_rule_unique" UNIQUE("user_id","grammar_rule_id")
);
--> statement-breakpoint
CREATE TABLE "protected_weekends" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"sabado" date NOT NULL,
	"domingo" date NOT NULL,
	"puntos_gastados" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "protected_weekends_user_sabado_unique" UNIQUE("user_id","sabado")
);
--> statement-breakpoint
CREATE TABLE "protection_point_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"motivo" text NOT NULL,
	"puntos" integer NOT NULL,
	"clave" text NOT NULL,
	"fecha_local" date NOT NULL,
	"saldo_resultante" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "protection_point_movements_user_clave_unique" UNIQUE("user_id","clave")
);
--> statement-breakpoint
ALTER TABLE "user_xp" ADD COLUMN "protection_points" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "chat_conversations" ADD CONSTRAINT "chat_conversations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_daily_usage" ADD CONSTRAINT "chat_daily_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_conversation_id_chat_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."chat_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_preferences" ADD CONSTRAINT "chat_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deep_grammar_practices" ADD CONSTRAINT "deep_grammar_practices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deep_grammar_practices" ADD CONSTRAINT "deep_grammar_practices_grammar_rule_id_grammar_rules_id_fk" FOREIGN KEY ("grammar_rule_id") REFERENCES "public"."grammar_rules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "protected_weekends" ADD CONSTRAINT "protected_weekends_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "protection_point_movements" ADD CONSTRAINT "protection_point_movements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chat_conversations_user_ultimo_idx" ON "chat_conversations" USING btree ("user_id","deleted_at","ultimo_mensaje_en");--> statement-breakpoint
CREATE INDEX "chat_messages_conversacion_created_idx" ON "chat_messages" USING btree ("conversation_id","created_at","id");--> statement-breakpoint
CREATE INDEX "deep_grammar_practices_user_idx" ON "deep_grammar_practices" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "protected_weekends_user_sabado_idx" ON "protected_weekends" USING btree ("user_id","sabado");--> statement-breakpoint
CREATE INDEX "protection_point_movements_user_created_idx" ON "protection_point_movements" USING btree ("user_id","created_at");