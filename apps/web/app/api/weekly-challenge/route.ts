import { NextResponse } from 'next/server'

import { registrarEvento } from '@/lib/analytics'
import { consumirLimite } from '@/lib/ia/limite'
import { enviarReto, obtenerOCrearReto } from '@/lib/reto'
import { esquemaSolicitudReto } from '@/lib/reto-esquemas'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 10

export const maxDuration = 30
export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async () => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  const reto = await obtenerOCrearReto(sesion.user.id)
  return NextResponse.json({ reto })
})

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`reto:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudReto.parse(await peticion.json())
  const resultado = await enviarReto(sesion.user.id, solicitud.oraciones)

  if (resultado.resumen) {
    await registrarEvento({
      userId: sesion.user.id,
      evento: {
        nombre: 'reto_completado',
        propiedades: {
          puntaje: resultado.reto.puntaje ?? 0,
          xpGanado: resultado.resumen.xpGanado,
        },
      },
    })
  }

  return NextResponse.json(resultado)
})
