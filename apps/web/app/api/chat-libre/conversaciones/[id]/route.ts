import { NextResponse } from 'next/server'

import {
  esquemaActualizarConversacionChatLibre,
  esquemaDetalleConversacionChatLibreQuery,
  esquemaParametrosIdConversacionChat,
} from '@/lib/chat-libre/esquemas'
import { responderServicioChat } from '@/lib/chat-libre/http'
import {
  actualizarConversacionServicioChat,
  eliminarConversacionServicioChat,
  obtenerDetalleConversacionChat,
} from '@/lib/chat-libre/servicio'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'
import { leerJsonPeticion } from '@/lib/leer-json-peticion'

const LIMITE_LEER_POR_MINUTO = 60
const LIMITE_ACTUALIZAR_POR_MINUTO = 30
const LIMITE_ELIMINAR_POR_MINUTO = 20

interface Contexto {
  params: Promise<{ id: string }>
}

export const GET = withErrorHandler<Contexto>(async (peticion, contexto) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`chat-libre:leer:${sesion.user.id}`, LIMITE_LEER_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const { id } = esquemaParametrosIdConversacionChat.parse(await contexto.params)
  const parametros = Object.fromEntries(new URL(peticion.url).searchParams)
  const consulta = esquemaDetalleConversacionChatLibreQuery.parse(parametros)
  const resultado = await obtenerDetalleConversacionChat(sesion.user.id, id, consulta)

  return responderServicioChat(resultado)
})

export const PATCH = withErrorHandler<Contexto>(async (peticion, contexto) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`chat-libre:actualizar:${sesion.user.id}`, LIMITE_ACTUALIZAR_POR_MINUTO)) {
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

  const cambios = esquemaActualizarConversacionChatLibre.parse(lectura.datos)
  const resultado = await actualizarConversacionServicioChat(sesion.user.id, id, cambios)

  return responderServicioChat(resultado)
})

export const DELETE = withErrorHandler<Contexto>(async (_peticion, contexto) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`chat-libre:eliminar:${sesion.user.id}`, LIMITE_ELIMINAR_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const { id } = esquemaParametrosIdConversacionChat.parse(await contexto.params)
  const resultado = await eliminarConversacionServicioChat(sesion.user.id, id)

  return responderServicioChat(resultado)
})
