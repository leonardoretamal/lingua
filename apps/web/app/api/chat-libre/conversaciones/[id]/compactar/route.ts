import { NextResponse } from 'next/server'

import {
  esquemaCompactarChatLibre,
  esquemaParametrosIdConversacionChat,
} from '@/lib/chat-libre/esquemas'
import { responderServicioChat } from '@/lib/chat-libre/http'
import { compactarConversacionChatServicio } from '@/lib/chat-libre/servicio'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'
import { leerJsonPeticion } from '@/lib/leer-json-peticion'

const LIMITE_POR_MINUTO = 10

export const maxDuration = 60

interface Contexto {
  params: Promise<{ id: string }>
}

export const POST = withErrorHandler<Contexto>(async (peticion, contexto) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`chat-libre:compactar:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const { id } = esquemaParametrosIdConversacionChat.parse(await contexto.params)
  const lectura = await leerJsonPeticion(peticion)

  if (!lectura.ok) {
    return lectura.respuesta
  }

  const solicitud = esquemaCompactarChatLibre.parse(lectura.datos)
  const resultado = await compactarConversacionChatServicio(sesion.user.id, id, solicitud)

  return responderServicioChat(resultado)
})
