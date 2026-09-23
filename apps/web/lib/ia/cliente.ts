import type {
  MetadataProveedorIa,
  MotorVoz,
  ProveedorIA,
  ResultadoCorreccionIa,
  ResultadoDiagnosticoIa,
  ResultadoTestIa,
  RespuestaConversacion,
} from '@lingua/types'

import { leerCuerpo, mensajeDeError, peticionJson } from '../peticion-json'
import {
  esquemaRespuestaConversacion,
  esquemaRespuestaCorreccion,
  esquemaRespuestaDiagnostico,
  esquemaRespuestaProbar,
  esquemaRespuestaTest,
  esquemaRespuestaTranscripcion,
  type SolicitudConversacion,
  type SolicitudCorreccion,
  type SolicitudDiagnostico,
  type SolicitudRefutacion,
} from './esquemas'

export interface RespuestaCorreccion {
  resultado: ResultadoCorreccionIa | ResultadoTestIa
  metadata: MetadataProveedorIa
}

export interface RespuestaConversacionIa {
  mensaje: RespuestaConversacion
  metadata: MetadataProveedorIa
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

export async function refutarCorreccion(
  solicitud: SolicitudRefutacion,
): Promise<{ resultado: ResultadoCorreccionIa; metadata: MetadataProveedorIa }> {
  const datos = await peticionJson('/api/refutar', solicitud)
  const resultado = esquemaRespuestaCorreccion.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La re-evaluación no tuvo el formato esperado')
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
    throw new Error(mensajeDeError(cuerpo) ?? 'No se pudo transcribir el audio')
  }

  const resultado = esquemaRespuestaTranscripcion.safeParse(cuerpo)

  if (!resultado.success) {
    throw new Error('La transcripción no tuvo el formato esperado')
  }

  return resultado.data.texto
}

export async function sintetizarAudio(
  texto: string,
): Promise<{ url: string; motor: MotorVoz } | null> {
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

    return { url: URL.createObjectURL(await respuesta.blob()), motor: 'gemini' }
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

export async function solicitarDiagnostico(
  solicitud: SolicitudDiagnostico,
): Promise<{ resultado: ResultadoDiagnosticoIa; metadata: MetadataProveedorIa }> {
  const datos = await peticionJson('/api/repaso/diagnostico', solicitud)
  const resultado = esquemaRespuestaDiagnostico.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El diagnóstico no tuvo el formato esperado')
  }

  return resultado.data
}
