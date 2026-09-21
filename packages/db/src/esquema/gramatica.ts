import {
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

import { lessons } from './cursos'
import { nivelCefr } from './enumeraciones'

export const grammarRules = pgTable(
  'grammar_rules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cefrLevel: nivelCefr('cefr_level').notNull(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    formula: text('formula').notNull(),
    examples: jsonb('examples').$type<unknown[]>().notNull(),
    exceptions: jsonb('exceptions').$type<unknown[]>().notNull(),
    comparisonEs: text('comparison_es'),
    comparisonEn: text('comparison_en'),
    comparisonZh: text('comparison_zh'),
    advancedExamples: jsonb('advanced_examples').$type<unknown[]>().notNull().default([]),
    etymology: text('etymology'),
    orden: integer('orden').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => [index('grammar_rules_cefr_orden_idx').on(t.cefrLevel, t.orden)],
)

export const lessonGrammar = pgTable(
  'lesson_grammar',
  {
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    grammarRuleId: uuid('grammar_rule_id')
      .notNull()
      .references(() => grammarRules.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.lessonId, t.grammarRuleId] })],
)
