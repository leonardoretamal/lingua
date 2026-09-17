import { NextResponse } from 'next/server'

import { consumirLimite } from '@/lib/ia/limite'
import { esquemaSolicitudProgreso } from '@/lib/progreso-esquemas'
import { registrarLeccionCompletada, registrarRepaso } from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 30

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`progreso:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudProgreso.parse(await peticion.json())

  if (solicitud.modo === 'leccion') {
    const resumen = await registrarLeccionCompletada(
      sesion.user.id,
      solicitud.leccionSlug,
      solicitud.resultados,
    )

    if (!resumen) {
      return NextResponse.json({ error: 'La lección no existe' }, { status: 404 })
    }

    return NextResponse.json({ resumen })
  }

  const resumen = await registrarRepaso(sesion.user.id, solicitud.resultados)

  return NextResponse.json({ resumen })
})
