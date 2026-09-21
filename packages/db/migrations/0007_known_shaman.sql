ALTER TABLE "journal_entries" ADD COLUMN "clarifications" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "grammar_rules" ADD COLUMN "comparison_en" text;--> statement-breakpoint
ALTER TABLE "grammar_rules" ADD COLUMN "comparison_zh" text;--> statement-breakpoint
ALTER TABLE "grammar_rules" ADD COLUMN "advanced_examples" jsonb DEFAULT '[]'::jsonb NOT NULL;