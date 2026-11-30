import type { MetadataProveedorIa, ProveedorIA } from '@lingua/types'
import { NoObjectGeneratedError, type LanguageModel } from 'ai'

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
  // Se aplica al valor crudo antes de validar. Sin ella, la cascada no cambia.
  normalizar?: (valor: unknown) => unknown
  // Opcionales: sin ellos se conserva el comportamiento por defecto de la
  // cascada (todos los proveedores configurados y 8 segundos por intento).
  timeoutMs?: number
  // Permite ajustar el margen por proveedor sin cambiar el global. Los
  // proveedores ausentes usan timeoutMs o el valor por defecto.
  timeoutPorProveedor?: Partial<Record<ProveedorIA, number>>
  proveedores?: ProveedorIA[]
  // Por tarea: apagado para conversacion y correccion en linea, alto para las
  // tareas que toleran pensar mas. Sin la opcion se mantiene apagado.
  razonamiento?: 'apagado' | 'alto'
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

const PROVEEDORES_CONOCIDOS = new Set(['nvidia', 'gemini', 'groq', 'ling', 'deepseek'])
const CATEGORIAS_FALLO = new Set(['tiempo', 'formato', 'error'])

// El detalle del proveedor se queda en los logs; al navegador solo viaja el
// nombre y la categoria del fallo.
function describirFalloBreve(proveedor: string, excepcion: unknown): string {
  if (!(excepcion instanceof Error)) {
    return `${proveedor}:error`
  }

  if (excepcion.name === 'AbortError' || excepcion.name === 'TimeoutError') {
    return `${proveedor}:tiempo`
  }

  if (NoObjectGeneratedError.isInstance(excepcion)) {
    return `${proveedor}:formato`
  }

  return `${proveedor}:error`
}

// Las filas viejas de ai_cache guardan el motivo largo. Al leerlas se reduce a
// proveedor y categoria, y un formato desconocido cae en error.
function resumirMotivoCache(motivo: string): string | undefined {
  const resumen = motivo
    .split(';')
    .map((parte) => parte.trim())
    .map((parte) => {
      const separador = parte.indexOf(':')

      if (separador === -1) {
        return null
      }

      const proveedor = parte.slice(0, separador).trim()
      const categoria = parte.slice(separador + 1).trim()

      if (!PROVEEDORES_CONOCIDOS.has(proveedor)) {
        return null
      }

      return `${proveedor}:${CATEGORIAS_FALLO.has(categoria) ? categoria : 'error'}`
    })
    .filter((parte): parte is string => parte !== null)
    .join('; ')

  return resumen === '' ? undefined : resumen
}

function normalizarBruto(
  normalizar: ((valor: unknown) => unknown) | undefined,
  bruto: unknown,
): unknown {
  return normalizar ? normalizar(bruto) : bruto
}

function textoCrudoDeObjetoNoGenerado(excepcion: unknown): string | null {
  if (
    NoObjectGeneratedError.isInstance(excepcion) &&
    typeof excepcion.text === 'string' &&
    excepcion.text.trim() !== ''
  ) {
    return excepcion.text
  }

  return null
}

type IntentoProveedor<T> = { ok: true; valor: T } | { ok: false; excepcion: unknown }

function recuperarDeTextoCrudo<T>(opciones: OpcionesCascada<T>, excepcion: unknown): T | undefined {
  if (!opciones.normalizar) {
    return undefined
  }

  const textoCrudo = textoCrudoDeObjetoNoGenerado(excepcion)

  if (textoCrudo === null) {
    return undefined
  }

  try {
    return opciones.validar(opciones.normalizar(textoCrudo))
  } catch {
    return undefined
  }
}

async function intentarProveedor<T>(
  opciones: OpcionesCascada<T>,
  proveedor: ProveedorIA,
): Promise<IntentoProveedor<T>> {
  try {
    const modelo = crearModeloIa(proveedor, { razonamiento: opciones.razonamiento })
    const timeoutProveedor =
      opciones.timeoutPorProveedor?.[proveedor] ?? opciones.timeoutMs ?? TIMEOUT_PROVEEDOR_MS
    const bruto = await opciones.ejecutar(modelo, AbortSignal.timeout(timeoutProveedor))
    return { ok: true, valor: opciones.validar(normalizarBruto(opciones.normalizar, bruto)) }
  } catch (excepcion) {
    const recuperado = recuperarDeTextoCrudo(opciones, excepcion)

    if (recuperado !== undefined) {
      return { ok: true, valor: recuperado }
    }

    return { ok: false, excepcion }
  }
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
      const valor = opciones.validar(normalizarBruto(opciones.normalizar, enCache.response))
      const fallbackReason = enCache.fallbackReason
        ? resumirMotivoCache(enCache.fallbackReason)
        : undefined
      const metadata: MetadataProveedorIa = {
        provider: enCache.provider,
        isFallback: enCache.isFallback,
        fallbackReason,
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
  const motivosBreves: string[] = []
  const inicioTotal = Date.now()

  for (const proveedor of disponibles) {
    const esFallback = fallos.length > 0
    const inicio = Date.now()
    const intento = await intentarProveedor(opciones, proveedor)

    if (!intento.ok) {
      const motivo = describirFallo(proveedor, intento.excepcion)
      fallos.push(motivo)
      motivosBreves.push(describirFalloBreve(proveedor, intento.excepcion))

      registrar('info', {
        evento: 'proveedor_ia_fallo',
        traceId,
        datos: { endpoint: opciones.endpoint, proveedor, motivo },
      })
      continue
    }

    const latencyMs = Date.now() - inicio
    const metadata: MetadataProveedorIa = {
      provider: proveedor,
      isFallback: esFallback,
      fallbackReason: motivosBreves.length > 0 ? motivosBreves.join('; ') : undefined,
      latencyMs,
    }

    await guardarCacheIa(baseDeDatos, {
      clave,
      endpoint: opciones.endpoint,
      provider: proveedor,
      isFallback: esFallback,
      fallbackReason: metadata.fallbackReason,
      response: intento.valor,
    })

    await registrarLogIa({
      userId: opciones.userId,
      endpoint: opciones.endpoint,
      metadata,
      traceId,
      request: opciones.resumen,
      response: intento.valor,
    })

    return { valor: intento.valor, metadata, traceId }
  }

  const metadata: MetadataProveedorIa = {
    provider: disponibles[disponibles.length - 1] ?? 'deepseek',
    isFallback: true,
    fallbackReason: motivosBreves.join('; '),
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
