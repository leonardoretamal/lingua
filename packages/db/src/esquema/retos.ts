import { date, integer, jsonb, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'

import { users } from './autenticacion'
import { grammarRules } from './gramatica'

export const weeklyChallenges = pgTable(
  'weekly_challenges',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    grammarRuleId: uuid('grammar_rule_id').references(() => grammarRules.id, {
      onDelete: 'set null',
    }),
    weekStart: date('week_start').notNull(),
    status: text('status').notNull().default('pendiente'),
    sentences: jsonb('sentences').$type<unknown[]>().notNull(),
    score: integer('score'),
    feedback: text('feedback'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [unique('weekly_challenges_user_week_unique').on(t.userId, t.weekStart)],
)
