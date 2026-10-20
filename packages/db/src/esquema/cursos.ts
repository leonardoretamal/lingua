import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'

import { nivelCefr } from './enumeraciones'

export const courses = pgTable('courses', {
  id: uuid('id').primaryKey().defaultRandom(),
  sourceLanguage: text('source_language').notNull(),
  targetLanguage: text('target_language').notNull(),
  targetLevel: nivelCefr('target_level').notNull(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export const units = pgTable(
  'units',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    cefrLevel: nivelCefr('cefr_level').notNull(),
    topikLevel: integer('topik_level').notNull(),
    orden: integer('orden').notNull(),
    titulo: text('titulo').notNull(),
    slug: text('slug').notNull(),
    descripcion: text('descripcion'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique('units_course_slug_unique').on(t.courseId, t.slug),
    index('units_course_orden_idx').on(t.courseId, t.orden),
  ],
)

export const lessons = pgTable(
  'lessons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    unitId: uuid('unit_id')
      .notNull()
      .references(() => units.id, { onDelete: 'cascade' }),
    cefrLevel: nivelCefr('cefr_level').notNull(),
    difficulty: integer('difficulty').notNull().default(1),
    orden: integer('orden').notNull(),
    tipo: text('tipo').notNull().default('estandar'),
    intencion: text('intencion').notNull().default('vocabulario'),
    duracionMinutos: integer('duracion_minutos').notNull().default(5),
    titulo: text('titulo').notNull(),
    slug: text('slug').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => [
    unique('lessons_unit_slug_unique').on(t.unitId, t.slug),
    index('lessons_unit_orden_idx').on(t.unitId, t.orden),
  ],
)
