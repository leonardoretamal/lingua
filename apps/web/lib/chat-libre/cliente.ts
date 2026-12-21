import type { EsfuerzoChatLibre, ProveedorChatLibre } from '@lingua/types'
import { z } from 'zod'

import { leerCuerpo } from '../peticion-json'
import {
  esquemaContextoVentanaChatLibre,
  esquemaCuotaChatLibre,
  esquemaRespuestaActualizarConversacionChatLibre,
  esquemaRespuestaCompactarChatLibre,
  esquemaRespuestaCrearConversacionChatLibre,
  esquemaRespuestaDetalleConversacionChatLibre,
  esquemaRespuestaEnviarMensajeChatLibre,
  esquemaRespuestaListaConversacionesChatLibre,
  esquemaRespuestaMasSugerenciasChatLibre,
  type ContextoVentanaChatLibre,
  type CuotaChatLibre,
  type RespuestaActualizarConversacionChatLibre,
  type RespuestaCompactarChatLibre,
  type RespuestaCrearConversacionChatLibre,
  type RespuestaDetalleConversacionChatLibre,
  type RespuestaEnviarMensajeChatLibre,
  type RespuestaListaConversacionesChatLibre,
  type RespuestaMasSugerenciasChatLibre,
} from './esquemas'

const TIEMPO_MAXIMO_CHAT_MS = 60000

export class ErrorChatLibreCliente extends Error {
  readonly codigo?: string
  readonly detalles?: unknown

  constructor(mensaje: string, codigo?: string, detalles?: unknown) {
    super(mensaje)
    this.name = 'ErrorChatLibreCliente'
    this.codigo = codigo
    this.detalles = detalles
  }
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function esCancelacion(excepcion: unknown): boolean {
  if (typeof excepcion !== 'object' || excepcion === null || !('name' in excepcion)) {
    return false
  }

  return excepcion.name === 'AbortError' || excepcion.name === 'TimeoutError'
}

async function solicitarChatLibre<T>(
  url: string,
  opciones: {
    metodo?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
    cuerpo?: unknown
  },
  esquema: z.ZodType<T>,
): Promise<T> {
  const metodo = opciones.metodo ?? 'GET'
  let respuesta: Response

  try {
    respuesta = await fetch(url, {
      method: metodo,
      credentials: 'same-origin',
      headers: opciones.cuerpo !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_CHAT_MS),
    })
  } catch (excepcion) {
    if (esCancelacion(excepcion)) {
      throw new ErrorChatLibreCliente(
        'La solicitud tardó demasiado. Intenta de nuevo.',
        'TIEMPO_AGOTADO',
      )
    }

    throw excepcion
  }

  const datos = await leerCuerpo(respuesta)

  if (!respuesta.ok) {
    const mensaje =
      esRegistro(datos) && typeof datos.error === 'string'
        ? datos.error
        : 'No se pudo completar la solicitud'
    const codigo = esRegistro(datos) && typeof datos.codigo === 'string' ? datos.codigo : undefined

    throw new ErrorChatLibreCliente(mensaje, codigo, datos)
  }

  const resultado = esquema.safeParse(datos)

  if (!resultado.success) {
    throw new ErrorChatLibreCliente(
      'La respuesta del chat no tuvo el formato esperado.',
      'FORMATO_INVALIDO',
    )
  }

  return resultado.data
}

export function contextoDeErrorChat(error: unknown): ContextoVentanaChatLibre | null {
  if (!(error instanceof ErrorChatLibreCliente) || !esRegistro(error.detalles)) {
    return null
  }

  const resultado = esquemaContextoVentanaChatLibre.safeParse(error.detalles.contexto)
  return resultado.success ? resultado.data : null
}

export function cuotaDeErrorChat(error: unknown): CuotaChatLibre | null {
  if (!(error instanceof ErrorChatLibreCliente) || !esRegistro(error.detalles)) {
    return null
  }

  const resultado = esquemaCuotaChatLibre.safeParse(error.detalles.cuota)
  return resultado.success ? resultado.data : null
}

export function motivoDeErrorChat(error: unknown): string | null {
  if (!(error instanceof ErrorChatLibreCliente) || !esRegistro(error.detalles)) {
    return null
  }

  return typeof error.detalles.motivo === 'string' ? error.detalles.motivo : null
}

export async function listarConversacionesChat(
  cursor: string | null,
): Promise<RespuestaListaConversacionesChatLibre> {
  const url = cursor
    ? `/api/chat-libre/conversaciones?cursor=${encodeURIComponent(cursor)}`
    : '/api/chat-libre/conversaciones'

  return solicitarChatLibre(url, {}, esquemaRespuestaListaConversacionesChatLibre)
}

export async function crearConversacionChat(entrada: {
  proveedor?: ProveedorChatLibre
  esfuerzo?: EsfuerzoChatLibre
}): Promise<RespuestaCrearConversacionChatLibre> {
  return solicitarChatLibre(
    '/api/chat-libre/conversaciones',
    { metodo: 'POST', cuerpo: entrada },
    esquemaRespuestaCrearConversacionChatLibre,
  )
}

export async function obtenerDetalleConversacionChat(
  id: string,
  cursor: string | null,
): Promise<RespuestaDetalleConversacionChatLibre> {
  const url = cursor
    ? `/api/chat-libre/conversaciones/${id}?cursor=${encodeURIComponent(cursor)}`
    : `/api/chat-libre/conversaciones/${id}`

  return solicitarChatLibre(url, {}, esquemaRespuestaDetalleConversacionChatLibre)
}

export async function actualizarConversacionChat(
  id: string,
  cambios: {
    titulo?: string
    proveedor?: ProveedorChatLibre
    esfuerzo?: EsfuerzoChatLibre
  },
): Promise<RespuestaActualizarConversacionChatLibre> {
  return solicitarChatLibre(
    `/api/chat-libre/conversaciones/${id}`,
    { metodo: 'PATCH', cuerpo: cambios },
    esquemaRespuestaActualizarConversacionChatLibre,
  )
}

export async function eliminarConversacionChat(id: string): Promise<void> {
  await solicitarChatLibre(
    `/api/chat-libre/conversaciones/${id}`,
    { metodo: 'DELETE' },
    z.object({ eliminada: z.literal(true) }),
  )
}

export async function enviarMensajeChat(
  id: string,
  entrada: {
    contenido: string
    proveedor: ProveedorChatLibre
    esfuerzo: EsfuerzoChatLibre
    claveIdempotencia: string
  },
): Promise<RespuestaEnviarMensajeChatLibre> {
  return solicitarChatLibre(
    `/api/chat-libre/conversaciones/${id}/mensajes`,
    { metodo: 'POST', cuerpo: entrada },
    esquemaRespuestaEnviarMensajeChatLibre,
  )
}

export async function compactarConversacionChat(
  id: string,
  entrada: { proveedor: ProveedorChatLibre; esfuerzo: EsfuerzoChatLibre },
): Promise<RespuestaCompactarChatLibre> {
  return solicitarChatLibre(
    `/api/chat-libre/conversaciones/${id}/compactar`,
    { metodo: 'POST', cuerpo: entrada },
    esquemaRespuestaCompactarChatLibre,
  )
}

export async function generarMasSugerenciasChat(entrada: {
  proveedor: ProveedorChatLibre
  esfuerzo: EsfuerzoChatLibre
  conversacionId?: string
}): Promise<RespuestaMasSugerenciasChatLibre> {
  return solicitarChatLibre(
    '/api/chat-libre/sugerencias',
    { metodo: 'POST', cuerpo: entrada },
    esquemaRespuestaMasSugerenciasChatLibre,
  )
}
