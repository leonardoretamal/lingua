import type { BaseDeDatos } from '@lingua/db'
import type { EsfuerzoChatLibre, MetadataProveedorIa, ProveedorIA } from '@lingua/types'
import { NoObjectGeneratedError, type LanguageModel } from 'ai'
import { and, count, eq, gte } from 'drizzle-orm'

import { obtenerBaseDeDatos } from '../base-de-datos'
import { registrar } from '../registro'
import { crearClaveCache, guardarCacheIa, leerCacheIa } from './cache'
import { ErrorProveedoresIa } from './errores'
import { PRESUPUESTO_TOTAL_MS, calcularCorteIntento, debeDescansarProveedor } from './limite'
import { MODELOS_IA, crearModeloIa, proveedoresDisponibles } from './proveedores'
import { registrarLogIa } from './registro'

export { calcularCorteIntento, debeDescansarProveedor } from './limite'

export const TIMEOUT_PROVEEDOR_MS = 8000
const VENTANA_CUOTA_PROVEEDOR_MS = 60_000
const TOPE_NVIDIA_POR_MINUTO = 35

export interface UsoIa {
  tokensEntrada: number
  tokensSalida: number
}

export interface ResultadoDesarrollado {
  valor: unknown
  uso?: UsoIa
}

export interface OpcionesCascada<T> {
  endpoint: string
  userId: string | null
  entrada: unknown
  resumen: Record<string, unknown>
  validar: (valor: unknown) => T
  ejecutar: (modelo: LanguageModel, signal: AbortSignal, proveedor: ProveedorIA) => Promise<unknown>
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
  // Tope total de la peticion, compartido por todos los intentos.
  presupuestoMs?: number
  // Chat libre: proveedor preferido primero y el resto como respaldo.
  proveedorPreferido?: ProveedorIA
  esfuerzo?: EsfuerzoChatLibre
  // Chat libre: sin cache ni texto de conversacion en ai_logs.
  sinCache?: boolean
  sinContenidoEnLogs?: boolean
  // Permite desenvolver un resultado con uso (generateObject devuelve object y usage).
  desenvolverResultado?: (bruto: unknown) => ResultadoDesarrollado
}

export interface ResultadoCascada<T> {
  valor: T
  metadata: MetadataProveedorIa
  traceId: string
  uso?: UsoIa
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

type IntentoProveedor<T> = { ok: true; valor: T; uso?: UsoIa } | { ok: false; excepcion: unknown }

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
  corteMs: number,
): Promise<IntentoProveedor<T>> {
  try {
    const modelo = crearModeloIa(proveedor, {
      razonamiento: opciones.razonamiento,
      esfuerzo: opciones.esfuerzo,
    })
    const bruto = await opciones.ejecutar(modelo, AbortSignal.timeout(corteMs), proveedor)
    const desarrollado = opciones.desenvolverResultado
      ? opciones.desenvolverResultado(bruto)
      : { valor: bruto }
    const valor = opciones.validar(normalizarBruto(opciones.normalizar, desarrollado.valor))
    return { ok: true, valor, uso: desarrollado.uso }
  } catch (excepcion) {
    const recuperado = recuperarDeTextoCrudo(opciones, excepcion)

    if (recuperado !== undefined) {
      return { ok: true, valor: recuperado }
    }

    return { ok: false, excepcion }
  }
}

// La cuota de NVIDIA es por cuenta, no por persona: dos usuarios concurrentes
// consumen el mismo cupo, asi que se cuenta por proveedor y sin filtrar usuario.
async function nvidiaDebeDescansar(
  baseDeDatos: BaseDeDatos,
  traceId: string,
  endpoint: string,
): Promise<boolean> {
  const desde = new Date(Date.now() - VENTANA_CUOTA_PROVEEDOR_MS)

  try {
    // Import diferido: el arnés de pruebas de Node no resuelve el paquete como
    // directorio, y la cuota solo se consulta en el servidor.
    const { aiLogs } = await import('@lingua/db')
    const [fila] = await baseDeDatos
      .select({ total: count() })
      .from(aiLogs)
      .where(and(eq(aiLogs.provider, 'nvidia'), gte(aiLogs.createdAt, desde)))

    return debeDescansarProveedor(Number(fila?.total ?? 0), TOPE_NVIDIA_POR_MINUTO)
  } catch (excepcion) {
    registrar('info', {
      evento: 'cuota_nvidia_no_disponible',
      traceId,
      datos: {
        endpoint,
        nombre: excepcion instanceof Error ? excepcion.name : 'desconocido',
      },
    })
    return false
  }
}

async function filtrarProveedoresPorCuota(
  baseDeDatos: BaseDeDatos,
  disponibles: ProveedorIA[],
  traceId: string,
  endpoint: string,
): Promise<ProveedorIA[]> {
  if (
    !disponibles.includes('nvidia') ||
    !(await nvidiaDebeDescansar(baseDeDatos, traceId, endpoint))
  ) {
    return disponibles
  }

  const restantes = disponibles.filter((proveedor) => proveedor !== 'nvidia')

  // Sin otro proveedor configurado, se conserva la lista: fallar por la guarda
  // de cupo seria peor que intentar el proveedor.
  if (restantes.length === 0) {
    return disponibles
  }

  registrar('info', {
    evento: 'proveedor_ia_en_descanso',
    traceId,
    datos: { endpoint, proveedor: 'nvidia', motivo: 'cuota_por_minuto' },
  })

  return restantes
}

export async function ejecutarCascada<T>(
  opciones: OpcionesCascada<T>,
): Promise<ResultadoCascada<T>> {
  const traceId = crypto.randomUUID()
  const baseDeDatos = obtenerBaseDeDatos()
  const clave = opciones.sinCache ? null : crearClaveCache(opciones.endpoint, opciones.entrada)
  const enCache = clave ? await leerCacheIa(baseDeDatos, clave) : null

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

  const base = opciones.proveedores ?? proveedoresDisponibles()
  const configurados =
    opciones.proveedorPreferido && base.includes(opciones.proveedorPreferido)
      ? [
          opciones.proveedorPreferido,
          ...base.filter((proveedor) => proveedor !== opciones.proveedorPreferido),
        ]
      : base

  if (configurados.length === 0) {
    throw new ErrorProveedoresIa('No hay proveedores de IA configurados')
  }

  const disponibles = await filtrarProveedoresPorCuota(
    baseDeDatos,
    configurados,
    traceId,
    opciones.endpoint,
  )

  const fallos: string[] = []
  const motivosBreves: string[] = []
  const inicioTotal = Date.now()
  const limitePresupuesto = inicioTotal + (opciones.presupuestoMs ?? PRESUPUESTO_TOTAL_MS)

  for (const proveedor of disponibles) {
    const corteProveedor =
      opciones.timeoutPorProveedor?.[proveedor] ?? opciones.timeoutMs ?? TIMEOUT_PROVEEDOR_MS
    const corte = calcularCorteIntento(limitePresupuesto - Date.now(), corteProveedor)

    if (corte === null) {
      if (fallos.length === 0) {
        fallos.push('presupuesto: se agotó el tiempo total')
        motivosBreves.push('presupuesto:tiempo')
      }

      registrar('info', {
        evento: 'cascada_sin_presupuesto',
        traceId,
        datos: { endpoint: opciones.endpoint, proveedor },
      })
      break
    }

    const esFallback = fallos.length > 0
    const inicio = Date.now()
    const intento = await intentarProveedor(opciones, proveedor, corte)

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

    if (opciones.esfuerzo) {
      metadata.model = MODELOS_IA[proveedor]
      metadata.effort = opciones.esfuerzo

      if (intento.uso) {
        metadata.inputTokens = intento.uso.tokensEntrada
        metadata.outputTokens = intento.uso.tokensSalida
      }
    }

    const resumenLog = opciones.esfuerzo
      ? {
          ...opciones.resumen,
          modelo: MODELOS_IA[proveedor],
          esfuerzo: opciones.esfuerzo,
          ...(intento.uso
            ? {
                tokensEntrada: intento.uso.tokensEntrada,
                tokensSalida: intento.uso.tokensSalida,
              }
            : {}),
        }
      : opciones.resumen

    if (clave && !opciones.sinCache) {
      await guardarCacheIa(baseDeDatos, {
        clave,
        endpoint: opciones.endpoint,
        provider: proveedor,
        isFallback: esFallback,
        fallbackReason: metadata.fallbackReason,
        response: intento.valor,
      })
    }

    await registrarLogIa({
      userId: opciones.userId,
      endpoint: opciones.endpoint,
      metadata,
      traceId,
      request: resumenLog,
      response: opciones.sinContenidoEnLogs ? undefined : intento.valor,
    })

    return { valor: intento.valor, metadata, traceId, uso: intento.uso }
  }

  const metadata: MetadataProveedorIa = {
    provider: disponibles[disponibles.length - 1] ?? 'deepseek',
    isFallback: true,
    fallbackReason: motivosBreves.join('; '),
    latencyMs: Date.now() - inicioTotal,
  }

  if (opciones.esfuerzo) {
    metadata.effort = opciones.esfuerzo
  }

  await registrarLogIa({
    userId: opciones.userId,
    endpoint: opciones.endpoint,
    metadata,
    traceId,
    request: opciones.resumen,
    error: opciones.sinContenidoEnLogs ? motivosBreves.join('; ') : fallos.join('; '),
  })

  throw new ErrorProveedoresIa(`Todos los proveedores fallaron: ${fallos.join('; ')}`)
}
