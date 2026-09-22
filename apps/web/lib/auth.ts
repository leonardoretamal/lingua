import { accounts, sessions, users, verifications } from '@lingua/db'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'

import { registrarEvento } from './analytics'
import { obtenerBaseDeDatos } from './base-de-datos'
import { obtenerEntornoServidor } from './entorno'

const { BETTER_AUTH_SECRET, BETTER_AUTH_URL } = obtenerEntornoServidor()

const ORIGENES_ADICIONALES =
  process.env.NODE_ENV === 'production' ? [] : ['http://localhost:3000', 'http://127.0.0.1:3000']

export const auth = betterAuth({
  baseURL: BETTER_AUTH_URL,
  secret: BETTER_AUTH_SECRET,
  trustedOrigins: [BETTER_AUTH_URL, ...ORIGENES_ADICIONALES],
  database: drizzleAdapter(obtenerBaseDeDatos(), {
    provider: 'pg',
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  advanced: {
    database: {
      generateId: () => crypto.randomUUID(),
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (usuario) => {
          await registrarEvento({ userId: usuario.id, evento: { nombre: 'registro' } })
        },
      },
    },
    session: {
      create: {
        after: async (sesion) => {
          await registrarEvento({ userId: sesion.userId, evento: { nombre: 'inicio_sesion' } })
        },
      },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
  },
})
