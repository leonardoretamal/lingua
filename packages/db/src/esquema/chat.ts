import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'

import { users } from './autenticacion'
import { nivelCefr, proveedorIa } from './enumeraciones'

export const rolMensajeChat = pgEnum('rol_mensaje_chat', ['usuario', 'asistente', 'sistema'])

export const chatConversations = pgTable(
  'chat_conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    titulo: text('titulo').notNull().default('Nueva conversación'),
    nivelCefr: nivelCefr('nivel_cefr').notNull(),
    proveedor: proveedorIa('proveedor'),
    esfuerzo: text('esfuerzo'),
    resumen: text('resumen'),
    resumenHasta: timestamp('resumen_hasta', { withTimezone: true }),
    ultimoMensajeEn: timestamp('ultimo_mensaje_en', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => [index('chat_conversations_user_ultimo_idx').on(t.userId, t.deletedAt, t.ultimoMensajeEn)],
)

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => chatConversations.id, { onDelete: 'cascade' }),
    rol: rolMensajeChat('rol').notNull(),
    contenido: text('contenido').notNull(),
    partes: jsonb('partes').$type<Record<string, unknown>>(),
    proveedor: proveedorIa('proveedor'),
    modelo: text('modelo'),
    esfuerzo: text('esfuerzo'),
    latenciaMs: integer('latencia_ms'),
    tokensEntrada: integer('tokens_entrada'),
    tokensSalida: integer('tokens_salida'),
    claveIdempotencia: text('clave_idempotencia'),
    cacheHit: boolean('cache_hit').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('chat_messages_conversacion_created_idx').on(t.conversationId, t.createdAt, t.id),
    unique('chat_messages_conversacion_clave_unique').on(t.conversationId, t.claveIdempotencia),
  ],
)

export const chatDailyUsage = pgTable(
  'chat_daily_usage',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fecha: date('fecha').notNull(),
    peticiones: integer('peticiones').notNull().default(0),
    tokensEntrada: integer('tokens_entrada').notNull().default(0),
    tokensSalida: integer('tokens_salida').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [unique('chat_daily_usage_user_fecha_unique').on(t.userId, t.fecha)],
)

export const chatPreferences = pgTable('chat_preferences', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  tier: text('tier').notNull().default('gratuito'),
  proveedor: proveedorIa('proveedor'),
  esfuerzo: text('esfuerzo'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})
