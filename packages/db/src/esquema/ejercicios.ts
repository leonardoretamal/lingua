import { index, integer, jsonb, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core'

import { lessons } from './cursos'
import { formalidad, nivelCefr, tipoEjercicio } from './enumeraciones'

export const exercises = pgTable(
  'exercises',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    cefrLevel: nivelCefr('cefr_level').notNull(),
    tipo: tipoEjercicio('tipo').notNull(),
    formality: formalidad('formality'),
    difficulty: integer('difficulty').notNull().default(1),
    orden: integer('orden').notNull().default(0),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('exercises_lesson_orden_idx').on(t.lessonId, t.orden)],
)
