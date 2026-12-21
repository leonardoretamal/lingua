import { NextResponse } from 'next/server'

import { consumirLimite } from '@/lib/ia/limite'
import { protegerFinDeSemana } from '@/lib/progreso'
import {
  esquemaRespuestaProtegerRacha,
  esquemaSolicitudProtegerRacha,
} from '@/lib/proteccion-racha-esquemas'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'
import { leerJsonPeticion } from '@/lib/leer-json-peticion'

const LIMITE_POR_MINUTO = 10

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`racha-proteger:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const lectura = await leerJsonPeticion(peticion)

  if (!lectura.ok) {
    return lectura.respuesta
  }

  const solicitud = esquemaSolicitudProtegerRacha.parse(lectura.datos)
  const resultado = await protegerFinDeSemana(sesion.user.id, solicitud.sabado)

  if (resultado.estado === 'fecha-invalida') {
    return NextResponse.json(
      { error: 'Solo puedes proteger el próximo fin de semana (sábado y domingo).' },
      { status: 400 },
    )
  }

  if (resultado.estado === 'ya-protegido') {
    return NextResponse.json({ error: 'Ese fin de semana ya está protegido.' }, { status: 409 })
  }

  if (resultado.estado === 'saldo-insuficiente') {
    const mensaje =
      resultado.faltan === 1
        ? 'Te falta 1 punto de protección para proteger el fin de semana.'
        : `Te faltan ${resultado.faltan} puntos de protección para proteger el fin de semana.`

    return NextResponse.json({ error: mensaje }, { status: 409 })
  }

  const respuesta = esquemaRespuestaProtegerRacha.parse({ resumen: resultado.resumen })

  return NextResponse.json(respuesta)
})
