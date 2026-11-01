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
    const ruta = new URL(peticion.url).pathname
    const metodo = peticion.method
    const inicio = Date.now()
    const traceId = crypto.randomUUID()

    registrar('info', { evento: 'peticion_inicio', traceId, datos: { ruta, metodo } })

    const finalizar = (respuesta: Response) => {
      registrar('info', {
        evento: 'peticion_fin',
        traceId,
        datos: { ruta, metodo, estado: respuesta.status, duracionMs: Date.now() - inicio },
      })

      return respuesta
    }

    try {
      const respuesta = await manejador(peticion, contexto)

      return finalizar(respuesta)
    } catch (excepcion) {
      if (excepcion instanceof ZodError) {
        return finalizar(
          NextResponse.json(
            {
              error: 'Datos inválidos',
              traceId,
              detalles: excepcion.issues.map((problema) => ({
                campo: problema.path.join('.'),
                mensaje: problema.message,
              })),
            },
            { status: 400 },
          ),
        )
      }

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

        return finalizar(
          NextResponse.json(
            {
              error:
                excepcion instanceof ErrorConfiguracionIa
                  ? 'La función de IA todavía no está configurada'
                  : 'El servicio de IA no está disponible. Intenta de nuevo.',
              traceId,
            },
            { status: 503 },
          ),
        )
      }

      registrar('error', {
        evento: 'error_no_controlado',
        traceId,
        datos: {
          mensaje: excepcion instanceof Error ? excepcion.message : 'error desconocido',
        },
      })

      return finalizar(
        NextResponse.json({ error: 'Ocurrió un error inesperado', traceId }, { status: 500 }),
      )
    }
  }
}
