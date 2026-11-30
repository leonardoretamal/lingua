import { index, integer, pgEnum, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'

import { users } from './autenticacion'
import { grammarRules } from './gramatica'

// Errores de respuestas abiertas, como las del reto semanal. No caben en
// user_mistakes porque ahi la llave foranea exige un ejercicio. El texto se
// guarda normalizado y la restriccion unica evita repetir la misma respuesta.
export const origenErrorTexto = pgEnum('origen_error_texto', ['reto'])

export const estadoErrorTexto = pgEnum('estado_error_texto', ['pendiente', 'resuelto'])

export const freeTextMistakes = pgTable(
  'free_text_mistakes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    texto: text('texto').notNull(),
    grammarRuleId: uuid('grammar_rule_id').references(() => grammarRules.id, {
      onDelete: 'set null',
    }),
    origen: origenErrorTexto('origen').notNull().default('reto'),
    estado: estadoErrorTexto('estado').notNull().default('pendiente'),
    veces: integer('veces').notNull().default(1),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique('free_text_mistakes_user_texto_unique').on(t.userId, t.texto),
    index('free_text_mistakes_user_estado_idx').on(t.userId, t.estado),
  ],
)
