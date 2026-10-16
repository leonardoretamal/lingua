import { index, integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'

import { users } from './autenticacion'
import { lessons } from './cursos'
import { exercises } from './ejercicios'
import { estadoError, origenError } from './enumeraciones'

// Bandeja de errores. Cada ejercicio fallado en una leccion, un repaso o una
// prueba de nivel deja una fila con su ciclo de vida: pendiente al entrar,
// en aprendizaje mientras se sigue practicando y resuelto cuando se acierta.
// No es un log: la sesion "Practicar errores" de /repasos la consume y un
// acierto la cierra. Una fila por persona y ejercicio (restriccion unica).
export const userMistakes = pgTable(
  'user_mistakes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id').references(() => lessons.id, { onDelete: 'cascade' }),
    estado: estadoError('estado').notNull().default('pendiente'),
    origen: origenError('origen').notNull(),
    aciertos: integer('aciertos').notNull().default(0),
    intentos: integer('intentos').notNull().default(0),
    ultimoDiagnostico: text('ultimo_diagnostico'),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique('user_mistakes_user_exercise_unique').on(t.userId, t.exerciseId),
    index('user_mistakes_user_estado_idx').on(t.userId, t.estado),
  ],
)
