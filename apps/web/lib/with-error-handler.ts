import { NextResponse } from 'next/server'
import { ZodError } from 'zod'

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
