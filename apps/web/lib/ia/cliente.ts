import type {
  MetadataProveedorIa,
  ProveedorIA,
  ResultadoCorreccionIa,
  ResultadoTestIa,
  RespuestaConversacion,
} from '@lingua/types'
import { z } from 'zod'

import {
  esquemaRespuestaConversacion,
  esquemaRespuestaCorreccion,
  esquemaRespuestaProbar,
  esquemaRespuestaTest,
  esquemaRespuestaTranscripcion,
  type SolicitudConversacion,
  type SolicitudCorreccion,
} from './esquemas'

const esquemaMensajeError = z.object({ error: z.string() })

export interface RespuestaCorreccion {
  resultado: ResultadoCorreccionIa | ResultadoTestIa
  metadata: MetadataProveedorIa
}

export interface RespuestaConversacionIa {
  mensaje: RespuestaConversacion
  metadata: MetadataProveedorIa
}

async function leerCuerpo(respuesta: Response): Promise<unknown> {
  try {
    return await respuesta.json()
  } catch {
    return null
  }
}

async function peticionJson(url: string, cuerpo: unknown): Promise<unknown> {
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
  const datos = await leerCuerpo(respuesta)

  if (!respuesta.ok) {
    const resultado = esquemaMensajeError.safeParse(datos)
    throw new Error(resultado.success ? resultado.data.error : 'No se pudo completar la solicitud')
  }

  return datos
}

export async function solicitarCorreccion(
  solicitud: SolicitudCorreccion,
): Promise<RespuestaCorreccion> {
  const datos = await peticionJson('/api/correct', solicitud)

  if (solicitud.modo === 'respuesta') {
    const resultado = esquemaRespuestaCorreccion.safeParse(datos)

    if (!resultado.success) {
      throw new Error('La corrección no tuvo el formato esperado')
    }

    return resultado.data
  }

  const resultado = esquemaRespuestaTest.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El test no tuvo el formato esperado')
  }

  return resultado.data
}

export async function solicitarConversacion(
  solicitud: SolicitudConversacion,
): Promise<RespuestaConversacionIa> {
  const datos = await peticionJson('/api/converse', solicitud)
  const resultado = esquemaRespuestaConversacion.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La respuesta de la conversación no tuvo el formato esperado')
  }

  return resultado.data
}

function nombreDeArchivo(archivo: Blob): string {
  const tipo = archivo.type.split(';')[0] ?? ''
  const extension = tipo === 'audio/ogg' ? 'ogg' : tipo === 'audio/webm' ? 'webm' : 'wav'
  return `audio.${extension}`
}

export async function transcribirAudio(archivo: Blob): Promise<string> {
  const datos = new FormData()
  datos.append('audio', archivo, nombreDeArchivo(archivo))

  const respuesta = await fetch('/api/stt', { method: 'POST', body: datos })
  const cuerpo = await leerCuerpo(respuesta)

  if (!respuesta.ok) {
    const resultado = esquemaMensajeError.safeParse(cuerpo)
    throw new Error(resultado.success ? resultado.data.error : 'No se pudo transcribir el audio')
  }

  const resultado = esquemaRespuestaTranscripcion.safeParse(cuerpo)

  if (!resultado.success) {
    throw new Error('La transcripción no tuvo el formato esperado')
  }

  return resultado.data.texto
}

export async function sintetizarAudio(texto: string): Promise<string | null> {
  try {
    const respuesta = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto, idioma: 'ko' }),
    })

    if (!respuesta.ok) {
      return null
    }

    const tipo = respuesta.headers.get('content-type') ?? ''

    if (!tipo.startsWith('audio/')) {
      return null
    }

    return URL.createObjectURL(await respuesta.blob())
  } catch {
    return null
  }
}

export async function probarProveedorIa(
  proveedor: ProveedorIA,
): Promise<{ latenciaMs: number; respuesta: string }> {
  const datos = await peticionJson('/api/ia/probar', { proveedor })
  const resultado = esquemaRespuestaProbar.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La prueba de conexión no tuvo el formato esperado')
  }

  return { latenciaMs: resultado.data.latenciaMs, respuesta: resultado.data.respuesta }
}
