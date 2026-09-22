import * as Sentry from '@sentry/nextjs'
import { NextResponse } from 'next/server'
import { ZodError } from 'zod'

import { ErrorConfiguracionIa, ErrorProveedoresIa } from './ia/errores'
import { registrar } from './registro'

type ManejadorRuta<Contexto> = (peticion: Request, contexto: Contexto) => Promise<Response>

export function withErrorHandler<Contexto = unknown>(
  manejador: ManejadorRuta<Contexto>,
): ManejadorRuta<Contexto> {
  return async (peticion, contexto) => {
    try {
      return await manejador(peticion, contexto)
    } catch (excepcion) {
      if (excepcion instanceof ZodError) {
        return NextResponse.json(
          {
            error: 'Datos inválidos',
            detalles: excepcion.issues.map((problema) => ({
              campo: problema.path.join('.'),
              mensaje: problema.message,
            })),
          },
          { status: 400 },
        )
      }

      const traceId = crypto.randomUUID()

      Sentry.captureException(excepcion, { tags: { traceId } })

      if (excepcion instanceof ErrorConfiguracionIa || excepcion instanceof ErrorProveedoresIa) {
        registrar('error', {
          evento:
            excepcion instanceof ErrorConfiguracionIa
              ? 'error_configuracion_ia'
              : 'error_proveedores_ia',
          traceId,
          datos: { mensaje: excepcion.message },
        })

        return NextResponse.json(
          {
            error:
              excepcion instanceof ErrorConfiguracionIa
                ? 'La función de IA todavía no está configurada'
                : 'El servicio de IA no está disponible. Intenta de nuevo.',
            traceId,
          },
          { status: 503 },
        )
      }

      registrar('error', {
        evento: 'error_no_controlado',
        traceId,
        datos: {
          mensaje: excepcion instanceof Error ? excepcion.message : 'error desconocido',
        },
      })

      return NextResponse.json({ error: 'Ocurrió un error inesperado', traceId }, { status: 500 })
    }
  }
}
