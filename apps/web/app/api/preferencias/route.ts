import { NextResponse } from 'next/server'

import { registrarEvento } from '@/lib/analytics'
import { consumirLimite } from '@/lib/ia/limite'
import {
  esquemaRespuestaPreferenciasAmpliada,
  esquemaSolicitudPreferenciasAmpliada,
} from '@/lib/preferencias-esquemas'
import { actualizarPreferencias } from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 20

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`preferencias:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudPreferenciasAmpliada.parse(await peticion.json())
  const preferencias = await actualizarPreferencias(sesion.user.id, {
    metaDiariaMinutos: solicitud.metaDiariaMinutos,
    modoGramaticaProfunda: solicitud.modoGramaticaProfunda,
    diasEstudio: solicitud.diasEstudio?.join(','),
    minutosSesion: solicitud.minutosSesion,
  })
  const respuesta = esquemaRespuestaPreferenciasAmpliada.parse({
    metaDiariaMinutos: preferencias.metaDiariaMinutos,
    modoGramaticaProfunda: preferencias.modoGramaticaProfunda,
    diasEstudio: preferencias.diasEstudio.split(',').map((dia) => Number(dia)),
    minutosSesion: preferencias.minutosSesion,
  })

  await registrarEvento({
    userId: sesion.user.id,
    evento: {
      nombre: 'preferencias_cambiadas',
      propiedades: {
        metaDiariaMinutos: respuesta.metaDiariaMinutos,
        modoGramaticaProfunda: respuesta.modoGramaticaProfunda,
        diasEstudio: respuesta.diasEstudio.join(','),
        minutosSesion: respuesta.minutosSesion,
      },
    },
  })

  return NextResponse.json(respuesta)
})
