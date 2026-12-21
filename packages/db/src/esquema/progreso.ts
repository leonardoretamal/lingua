import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'

import { users } from './autenticacion'
import { lessons } from './cursos'
import { exercises } from './ejercicios'

export const userProgress = pgTable(
  'user_progress',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    completed: boolean('completed').notNull().default(false),
    score: integer('score').notNull().default(0),
    xp: integer('xp').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [unique('user_progress_user_lesson_unique').on(t.userId, t.lessonId)],
)

export const userXp = pgTable('user_xp', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' })
    .unique(),
  totalXp: integer('total_xp').notNull().default(0),
  level: integer('level').notNull().default(1),
  streak: integer('streak').notNull().default(0),
  streakFreezes: integer('streak_freezes').notNull().default(0),
  streakFreezeMonth: text('streak_freeze_month'),
  // Puntos ganados con misiones para canjear proteccion de fin de semana.
  protectionPoints: integer('protection_points').notNull().default(0),
  lastPracticeDate: date('last_practice_date'),
  dailyGoalMinutes: integer('daily_goal_minutes').notNull().default(5),
  // Dias de estudio en ISO 8601 (1 = lunes, 7 = domingo), separados por coma.
  // El valor por defecto mantiene el comportamiento previo: todos los dias.
  diasEstudio: text('dias_estudio').notNull().default('1,2,3,4,5,6,7'),
  minutosSesion: integer('minutos_sesion').notNull().default(10),
  deepGrammarMode: boolean('deep_grammar_mode').notNull().default(false),
  reminderEnabled: boolean('reminder_enabled').notNull().default(true),
  reminderHour: integer('reminder_hour').notNull().default(9),
  reminderTimezone: text('reminder_timezone').notNull().default('America/Lima'),
  lastReminderSentAt: timestamp('last_reminder_sent_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

// Veredicto de una evaluacion de leccion de chat o llamada, emitido por el
// servidor despues de evaluar con la IA. El cierre de progreso exige consumir
// una fila vigente y sin usar, y usa el puntaje guardado aqui en vez del que
// mande el cliente.
export const lessonEvaluations = pgTable(
  'lesson_evaluations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    lessonSlug: text('lesson_slug').notNull(),
    modo: text('modo').notNull(),
    puntaje: integer('puntaje').notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('lesson_evaluations_user_lesson_idx').on(t.userId, t.lessonSlug),
    index('lesson_evaluations_user_expira_idx').on(t.userId, t.expiresAt),
  ],
)

// Registro de claves de idempotencia del envio de progreso. La clave es unica
// en toda la tabla y pertenece a una persona: un reenvio devuelve el mismo
// resultado sin volver a otorgar XP ni reprogramar tarjetas.
export const progresoIdempotencia = pgTable('progreso_idempotencia', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  clave: text('clave').notNull().unique(),
  respuesta: jsonb('respuesta')
    .$type<{ estado: number | 'en-proceso'; cuerpo?: unknown }>()
    .notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export const reviewCards = pgTable(
  'review_cards',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    easeFactor: real('ease_factor').notNull().default(2.5),
    interval: integer('interval').notNull().default(0),
    nextReview: timestamp('next_review', { withTimezone: true }).notNull().defaultNow(),
    repetitions: integer('repetitions').notNull().default(0),
    failureCount: integer('failure_count').notNull().default(0),
    reviewCount: integer('review_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique('review_cards_user_exercise_unique').on(t.userId, t.exerciseId),
    index('review_cards_user_next_review_idx').on(t.userId, t.nextReview),
  ],
)

export const achievements = pgTable('achievements', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  requirement: jsonb('requirement').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export const userAchievements = pgTable(
  'user_achievements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    achievementId: uuid('achievement_id')
      .notNull()
      .references(() => achievements.id, { onDelete: 'cascade' }),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('user_achievements_user_achievement_unique').on(t.userId, t.achievementId)],
)

// Fuerza de cada palabra para la persona: se actualiza al responder ejercicios
// que la contienen y permite filtrar el repaso a lo mas debil.
export const vocabularyStrength = pgTable(
  'vocabulary_strength',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    word: text('word').notNull(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    strength: text('strength').notNull().default('WEAK'),
    aciertos: integer('aciertos').notNull().default(0),
    fallos: integer('fallos').notNull().default(0),
    lastPracticedAt: timestamp('last_practiced_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique('vocabulary_strength_user_word_unique').on(t.userId, t.word),
    index('vocabulary_strength_user_strength_idx').on(t.userId, t.strength),
  ],
)
