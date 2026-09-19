import { NextResponse } from 'next/server'

import { consumirLimite } from '@/lib/ia/limite'
import { eliminarSuscripcion } from '@/lib/push'
import { esquemaSolicitudDesuscripcion } from '@/lib/push-esquemas'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 20

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`push:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudDesuscripcion.parse(await peticion.json())
  const resultado = await eliminarSuscripcion(sesion.user.id, solicitud.endpoint)

  return NextResponse.json({ suscrito: false, restantes: resultado.restantes })
})
