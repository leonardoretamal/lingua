import { NextResponse } from 'next/server'

import {
  esquemaCrearConversacionChatLibre,
  esquemaListarConversacionesChatLibreQuery,
} from '@/lib/chat-libre/esquemas'
import { responderServicioChat } from '@/lib/chat-libre/http'
import {
  crearNuevaConversacionChat,
  listarConversacionesServicioChat,
} from '@/lib/chat-libre/servicio'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'
import { leerJsonPeticion } from '@/lib/leer-json-peticion'

const LIMITE_LISTAR_POR_MINUTO = 60
const LIMITE_CREAR_POR_MINUTO = 20

export const GET = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`chat-libre:listar:${sesion.user.id}`, LIMITE_LISTAR_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const parametros = Object.fromEntries(new URL(peticion.url).searchParams)
  const consulta = esquemaListarConversacionesChatLibreQuery.parse(parametros)
  const lista = await listarConversacionesServicioChat(sesion.user.id, consulta)

  return NextResponse.json(lista)
})

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`chat-libre:crear:${sesion.user.id}`, LIMITE_CREAR_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const lectura = await leerJsonPeticion(peticion)

  if (!lectura.ok) {
    return lectura.respuesta
  }

  const solicitud = esquemaCrearConversacionChatLibre.parse(lectura.datos)
  const resultado = await crearNuevaConversacionChat(sesion.user.id, solicitud)

  return responderServicioChat(resultado)
})
