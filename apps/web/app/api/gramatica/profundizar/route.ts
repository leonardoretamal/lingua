import { NextResponse } from 'next/server'

import { consumirLimite } from '@/lib/ia/limite'
import {
  esquemaRespuestaPracticaProfunda,
  esquemaSolicitudPracticaProfunda,
} from '@/lib/gramatica-profunda-esquemas'
import { registrarPracticaProfunda } from '@/lib/gramatica-profunda-servidor'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'
import { leerJsonPeticion } from '@/lib/leer-json-peticion'

const LIMITE_POR_MINUTO = 30

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`gramatica-profundizar:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const lectura = await leerJsonPeticion(peticion)

  if (!lectura.ok) {
    return lectura.respuesta
  }

  const solicitud = esquemaSolicitudPracticaProfunda.parse(lectura.datos)
  const resultado = await registrarPracticaProfunda(
    sesion.user.id,
    solicitud.slug,
    solicitud.respuestas,
  )

  if (resultado.estado === 'no-existe') {
    return NextResponse.json({ error: 'La regla no existe' }, { status: 404 })
  }

  if (resultado.estado === 'bloqueada') {
    return NextResponse.json(
      {
        error: 'Esta regla todavía está bloqueada. Avanza en el nivel actual para desbloquearla.',
      },
      { status: 403 },
    )
  }

  if (resultado.estado === 'no-disponible') {
    return NextResponse.json(
      { error: 'La práctica profunda no está disponible para esta regla.' },
      { status: 403 },
    )
  }

  if (resultado.estado === 'respuestas-invalidas') {
    return NextResponse.json(
      { error: 'Las respuestas no corresponden a las preguntas de esta regla.' },
      { status: 400 },
    )
  }

  return NextResponse.json(esquemaRespuestaPracticaProfunda.parse(resultado.respuesta))
})
