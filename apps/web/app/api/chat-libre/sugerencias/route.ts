import { NextResponse } from 'next/server'

import { esquemaSugerenciasIaChatLibre } from '@/lib/chat-libre/esquemas'
import { responderServicioChat } from '@/lib/chat-libre/http'
import { generarMasSugerenciasChatServicio } from '@/lib/chat-libre/servicio'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'
import { leerJsonPeticion } from '@/lib/leer-json-peticion'

const LIMITE_POR_MINUTO = 10

export const maxDuration = 60

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`chat-libre:sugerencias:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const lectura = await leerJsonPeticion(peticion)

  if (!lectura.ok) {
    return lectura.respuesta
  }

  const solicitud = esquemaSugerenciasIaChatLibre.parse(lectura.datos)
  const resultado = await generarMasSugerenciasChatServicio(sesion.user.id, solicitud)

  return responderServicioChat(resultado)
})
