import { date, index, integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'

import { users } from './autenticacion'

export const protectionPointMovements = pgTable(
  'protection_point_movements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    motivo: text('motivo').notNull(),
    puntos: integer('puntos').notNull(),
    clave: text('clave').notNull(),
    fechaLocal: date('fecha_local').notNull(),
    saldoResultante: integer('saldo_resultante').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('protection_point_movements_user_clave_unique').on(t.userId, t.clave),
    index('protection_point_movements_user_created_idx').on(t.userId, t.createdAt),
  ],
)

export const protectedWeekends = pgTable(
  'protected_weekends',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sabado: date('sabado').notNull(),
    domingo: date('domingo').notNull(),
    puntosGastados: integer('puntos_gastados').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('protected_weekends_user_sabado_unique').on(t.userId, t.sabado),
    index('protected_weekends_user_sabado_idx').on(t.userId, t.sabado),
  ],
)

// Dias con al menos una practica registrada, en la zona horaria de la persona.
// xpGanado acumula el XP nuevo del dia (no el historico de user_progress) para
// evaluar la mision diaria sin contar XP viejo al repetir una leccion.
export const practiceDays = pgTable(
  'practice_days',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fecha: date('fecha').notNull(),
    xpGanado: integer('xp_ganado').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('practice_days_user_fecha_unique').on(t.userId, t.fecha)],
)
