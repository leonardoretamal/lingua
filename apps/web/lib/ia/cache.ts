import { createHash } from 'node:crypto'

import type { ProveedorIA } from '@lingua/types'
import { aiCache, type BaseDeDatos } from '@lingua/db'
import { and, eq, gt } from 'drizzle-orm'

export const VIGENCIA_CACHE_MS = 7 * 24 * 60 * 60 * 1000

export function crearClaveCache(endpoint: string, entrada: unknown): string {
  return createHash('sha256')
    .update(`${endpoint}:${JSON.stringify(entrada)}`)
    .digest('hex')
}

export interface FilaCacheIa {
  provider: ProveedorIA
  isFallback: boolean
  fallbackReason: string | null
  response: unknown
}

export async function leerCacheIa(
  baseDeDatos: BaseDeDatos,
  clave: string,
): Promise<FilaCacheIa | null> {
  const filas = await baseDeDatos
    .select({
      provider: aiCache.provider,
      isFallback: aiCache.isFallback,
      fallbackReason: aiCache.fallbackReason,
      response: aiCache.response,
    })
    .from(aiCache)
    .where(and(eq(aiCache.cacheKey, clave), gt(aiCache.expiresAt, new Date())))
    .limit(1)

  return filas[0] ?? null
}

export interface EntradaGuardarCache {
  clave: string
  endpoint: string
  provider: ProveedorIA
  isFallback: boolean
  fallbackReason?: string
  response: unknown
}

export async function guardarCacheIa(
  baseDeDatos: BaseDeDatos,
  entrada: EntradaGuardarCache,
): Promise<void> {
  const ahora = new Date()
  const expira = new Date(ahora.getTime() + VIGENCIA_CACHE_MS)

  await baseDeDatos
    .insert(aiCache)
    .values({
      cacheKey: entrada.clave,
      endpoint: entrada.endpoint,
      provider: entrada.provider,
      isFallback: entrada.isFallback,
      fallbackReason: entrada.fallbackReason ?? null,
      response: entrada.response,
      expiresAt: expira,
    })
    .onConflictDoUpdate({
      target: aiCache.cacheKey,
      set: {
        provider: entrada.provider,
        isFallback: entrada.isFallback,
        fallbackReason: entrada.fallbackReason ?? null,
        response: entrada.response,
        expiresAt: expira,
        updatedAt: ahora,
      },
    })
}
