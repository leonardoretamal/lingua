import type { MetadataProveedorIa, ProveedorIA } from '@lingua/types'
import type { LanguageModel } from 'ai'

import { obtenerBaseDeDatos } from '../base-de-datos'
import { registrar } from '../registro'
import { crearClaveCache, guardarCacheIa, leerCacheIa } from './cache'
import { ErrorProveedoresIa } from './errores'
import { crearModeloIa, proveedoresDisponibles } from './proveedores'
import { registrarLogIa } from './registro'

export const TIMEOUT_PROVEEDOR_MS = 8000

export interface OpcionesCascada<T> {
  endpoint: string
  userId: string | null
  entrada: unknown
  resumen: Record<string, unknown>
  validar: (valor: unknown) => T
  ejecutar: (modelo: LanguageModel, signal: AbortSignal) => Promise<unknown>
  // Opcionales: sin ellos se conserva el comportamiento por defecto de la
  // cascada (todos los proveedores configurados y 8 segundos por intento).
  timeoutMs?: number
  // Permite ajustar el margen por proveedor sin cambiar el global. Los
  // proveedores ausentes usan timeoutMs o el valor por defecto.
  timeoutPorProveedor?: Partial<Record<ProveedorIA, number>>
  proveedores?: ProveedorIA[]
}

export interface ResultadoCascada<T> {
  valor: T
  metadata: MetadataProveedorIa
  traceId: string
}

function describirFallo(proveedor: string, excepcion: unknown): string {
  if (!(excepcion instanceof Error)) {
    return `${proveedor}: error desconocido`
  }

  if (excepcion.name === 'AbortError' || excepcion.name === 'TimeoutError') {
    return `${proveedor}: se agotó el tiempo de espera`
  }

  const primeraLinea = excepcion.message.split('\n')[0]?.slice(0, 160) ?? 'error desconocido'
  return `${proveedor}: ${primeraLinea}`
}

export async function ejecutarCascada<T>(
  opciones: OpcionesCascada<T>,
): Promise<ResultadoCascada<T>> {
  const traceId = crypto.randomUUID()
  const baseDeDatos = obtenerBaseDeDatos()
  const clave = crearClaveCache(opciones.endpoint, opciones.entrada)
  const enCache = await leerCacheIa(baseDeDatos, clave)

  if (enCache) {
    try {
      const valor = opciones.validar(enCache.response)
      const metadata: MetadataProveedorIa = {
        provider: enCache.provider,
        isFallback: enCache.isFallback,
        fallbackReason: enCache.fallbackReason ?? undefined,
        latencyMs: 0,
        cacheHit: true,
      }

      await registrarLogIa({
        userId: opciones.userId,
        endpoint: opciones.endpoint,
        metadata,
        traceId,
        request: { ...opciones.resumen, cacheHit: true },
      })

      return { valor, metadata, traceId }
    } catch {
      registrar('info', {
        evento: 'cache_ia_descartada',
        traceId,
        datos: { endpoint: opciones.endpoint },
      })
    }
  }

  const disponibles = opciones.proveedores ?? proveedoresDisponibles()

  if (disponibles.length === 0) {
    throw new ErrorProveedoresIa('No hay proveedores de IA configurados')
  }

  const fallos: string[] = []
  const inicioTotal = Date.now()

  for (const proveedor of disponibles) {
    const esFallback = fallos.length > 0
    const inicio = Date.now()

    try {
      const modelo = crearModeloIa(proveedor)
      const timeoutProveedor =
        opciones.timeoutPorProveedor?.[proveedor] ?? opciones.timeoutMs ?? TIMEOUT_PROVEEDOR_MS
      const bruto = await opciones.ejecutar(modelo, AbortSignal.timeout(timeoutProveedor))
      const valor = opciones.validar(bruto)
      const latencyMs = Date.now() - inicio
      const metadata: MetadataProveedorIa = {
        provider: proveedor,
        isFallback: esFallback,
        fallbackReason: fallos.length > 0 ? fallos.join('; ') : undefined,
        latencyMs,
      }

      await guardarCacheIa(baseDeDatos, {
        clave,
        endpoint: opciones.endpoint,
        provider: proveedor,
        isFallback: esFallback,
        fallbackReason: metadata.fallbackReason,
        response: valor,
      })

      await registrarLogIa({
        userId: opciones.userId,
        endpoint: opciones.endpoint,
        metadata,
        traceId,
        request: opciones.resumen,
        response: valor,
      })

      return { valor, metadata, traceId }
    } catch (excepcion) {
      const motivo = describirFallo(proveedor, excepcion)
      fallos.push(motivo)

      registrar('info', {
        evento: 'proveedor_ia_fallo',
        traceId,
        datos: { endpoint: opciones.endpoint, proveedor, motivo },
      })
    }
  }

  const metadata: MetadataProveedorIa = {
    provider: disponibles[disponibles.length - 1] ?? 'deepseek',
    isFallback: true,
    fallbackReason: fallos.join('; '),
    latencyMs: Date.now() - inicioTotal,
  }

  await registrarLogIa({
    userId: opciones.userId,
    endpoint: opciones.endpoint,
    metadata,
    traceId,
    request: opciones.resumen,
    error: fallos.join('; '),
  })

  throw new ErrorProveedoresIa(`Todos los proveedores fallaron: ${fallos.join('; ')}`)
}
