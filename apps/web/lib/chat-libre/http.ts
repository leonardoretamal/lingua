import { NextResponse } from 'next/server'

import type { ResultadoServicioChat } from './servicio'

export function responderServicioChat<T>(resultado: ResultadoServicioChat<T>): NextResponse {
  if (!resultado.ok) {
    return NextResponse.json(
      {
        error: resultado.error,
        codigo: resultado.codigo,
        ...(resultado.detalles ?? {}),
      },
      { status: resultado.estado },
    )
  }

  return NextResponse.json(resultado.data)
}
