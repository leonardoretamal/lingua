import { boolean, index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { users } from './autenticacion'
import { proveedorIa } from './enumeraciones'

export const aiCache = pgTable(
  'ai_cache',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cacheKey: text('cache_key').notNull().unique(),
    endpoint: text('endpoint').notNull(),
    provider: proveedorIa('provider').notNull(),
    isFallback: boolean('is_fallback').notNull().default(false),
    fallbackReason: text('fallback_reason'),
    response: jsonb('response').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('ai_cache_expires_at_idx').on(t.expiresAt)],
)

export const aiLogs = pgTable(
  'ai_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    endpoint: text('endpoint').notNull(),
    provider: proveedorIa('provider').notNull(),
    isFallback: boolean('is_fallback').notNull().default(false),
    fallbackReason: text('fallback_reason'),
    latencyMs: integer('latency_ms').notNull(),
    traceId: text('trace_id').notNull(),
    request: jsonb('request').$type<Record<string, unknown>>(),
    response: jsonb('response'),
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('ai_logs_created_at_idx').on(t.createdAt)],
)
