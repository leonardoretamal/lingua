import { index, integer, pgTable, timestamp, unique, uuid } from 'drizzle-orm/pg-core'

import { users } from './autenticacion'
import { grammarRules } from './gramatica'

// Una regla puede practicarse en profundidad muchas veces, pero el XP se
// otorga una sola vez por persona y regla. El mejor puntaje se conserva.
export const deepGrammarPractices = pgTable(
  'deep_grammar_practices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    grammarRuleId: uuid('grammar_rule_id')
      .notNull()
      .references(() => grammarRules.id, { onDelete: 'cascade' }),
    mejorPuntaje: integer('mejor_puntaje').notNull().default(0),
    intentos: integer('intentos').notNull().default(0),
    xpOtorgado: integer('xp_otorgado').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique('deep_grammar_practices_user_rule_unique').on(t.userId, t.grammarRuleId),
    index('deep_grammar_practices_user_idx').on(t.userId),
  ],
)
