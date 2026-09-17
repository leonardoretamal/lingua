import type { MetadataProveedorIa } from '@lingua/types'
import { aiLogs } from '@lingua/db'

import { obtenerBaseDeDatos } from '../base-de-datos'
import { registrar } from '../registro'

export interface EntradaLogIa {
  userId: string | null
  endpoint: string
  metadata: MetadataProveedorIa
  traceId: string
  request: Record<string, unknown>
  response?: unknown
  error?: string
}

export async function registrarLogIa(entrada: EntradaLogIa): Promise<void> {
  try {
    await obtenerBaseDeDatos()
      .insert(aiLogs)
      .values({
        userId: entrada.userId,
        endpoint: entrada.endpoint,
        provider: entrada.metadata.provider,
        isFallback: entrada.metadata.isFallback,
        fallbackReason: entrada.metadata.fallbackReason ?? null,
        latencyMs: entrada.metadata.latencyMs,
        traceId: entrada.traceId,
        request: entrada.request,
        response: entrada.response,
        error: entrada.error,
      })
  } catch (excepcion) {
    registrar('error', {
      evento: 'error_registro_log_ia',
      traceId: entrada.traceId,
      datos: {
        mensaje: excepcion instanceof Error ? excepcion.message : 'error desconocido',
      },
    })
  }
}
