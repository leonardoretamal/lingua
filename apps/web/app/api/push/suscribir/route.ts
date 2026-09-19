import { NextResponse } from 'next/server'

import { consumirLimite } from '@/lib/ia/limite'
import { actualizarPreferenciasRecordatorio, guardarSuscripcion } from '@/lib/push'
import { esquemaSolicitudSuscripcion } from '@/lib/push-esquemas'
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

  const solicitud = esquemaSolicitudSuscripcion.parse(await peticion.json())

  await guardarSuscripcion(
    sesion.user.id,
    solicitud.suscripcion,
    peticion.headers.get('user-agent'),
  )
  await actualizarPreferenciasRecordatorio(sesion.user.id, {
    habilitado: true,
    hora: solicitud.hora,
    zonaHoraria: solicitud.zonaHoraria,
  })

  return NextResponse.json({ suscrito: true })
})
