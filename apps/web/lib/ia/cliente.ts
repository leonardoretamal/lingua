import type {
  ContextoChat,
  ContextoLlamadaLeccion,
  MensajeConversacion,
  MetadataProveedorIa,
  ProveedorIA,
  ResultadoChatIa,
  ResultadoCorreccionIa,
  ResultadoDiagnosticoIa,
  ResultadoExplicacionIa,
  ResultadoLlamadaIa,
  ResultadoTestIa,
  RespuestaConversacion,
} from '@lingua/types'

import { leerCuerpo, mensajeDeError, peticionJson } from '../peticion-json'
import {
  esquemaRespuestaChatEvaluacion,
  esquemaRespuestaChatMensaje,
  esquemaRespuestaConversacion,
  esquemaRespuestaCorreccion,
  esquemaRespuestaDiagnostico,
  esquemaRespuestaExplicacion,
  esquemaRespuestaLlamadaEvaluacion,
  esquemaRespuestaLlamadaMensaje,
  esquemaRespuestaProbar,
  esquemaRespuestaTest,
  esquemaRespuestaTranscripcion,
  type SolicitudConversacion,
  type SolicitudCorreccion,
  type SolicitudDiagnostico,
  type SolicitudExplicacion,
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

export async function iniciarChat(contexto: ContextoChat): Promise<RespuestaConversacionIa> {
  const datos = await peticionJson('/api/chat', { accion: 'iniciar', contexto })
  const resultado = esquemaRespuestaChatMensaje.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El chat no tuvo el formato esperado')
  }

  return resultado.data
}

export async function iniciarLlamada(
  contexto: ContextoLlamadaLeccion,
): Promise<RespuestaConversacionIa> {
  const datos = await peticionJson('/api/llamada', { accion: 'iniciar', contexto })
  const resultado = esquemaRespuestaLlamadaMensaje.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La llamada no tuvo el formato esperado')
  }

  return resultado.data
}

export async function responderChat(
  contexto: ContextoChat,
  historial: MensajeConversacion[],
): Promise<RespuestaConversacionIa> {
  const datos = await peticionJson('/api/chat', { accion: 'responder', contexto, historial })
  const resultado = esquemaRespuestaChatMensaje.safeParse(datos)

  if (!resultado.success) {
    throw new Error('El chat no tuvo el formato esperado')
  }

  return resultado.data
}

export async function responderLlamada(
  contexto: ContextoLlamadaLeccion,
  historial: MensajeConversacion[],
): Promise<RespuestaConversacionIa> {
  const datos = await peticionJson('/api/llamada', { accion: 'responder', contexto, historial })
  const resultado = esquemaRespuestaLlamadaMensaje.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La llamada no tuvo el formato esperado')
  }

  return resultado.data
}

export async function evaluarChat(
  contexto: ContextoChat,
  historial: MensajeConversacion[],
): Promise<{ resultado: ResultadoChatIa; metadata: MetadataProveedorIa; verificacion: string }> {
  const datos = await peticionJson('/api/chat', { accion: 'evaluar', contexto, historial })
  const resultado = esquemaRespuestaChatEvaluacion.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La evaluación del chat no tuvo el formato esperado')
  }

  return resultado.data
}

export async function evaluarLlamada(
  contexto: ContextoLlamadaLeccion,
  historial: MensajeConversacion[],
): Promise<{ resultado: ResultadoLlamadaIa; metadata: MetadataProveedorIa; verificacion: string }> {
  const datos = await peticionJson('/api/llamada', { accion: 'evaluar', contexto, historial })
  const resultado = esquemaRespuestaLlamadaEvaluacion.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La evaluación de la llamada no tuvo el formato esperado')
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

  let respuesta: Response

  try {
    respuesta = await fetch('/api/stt', {
      method: 'POST',
      body: datos,
      signal: AbortSignal.timeout(45000),
    })
  } catch (excepcion) {
    const nombre =
      typeof excepcion === 'object' && excepcion !== null && 'name' in excepcion
        ? excepcion.name
        : undefined

    if (nombre === 'AbortError' || nombre === 'TimeoutError') {
      throw new Error('La transcripción tardó demasiado. Intenta de nuevo.')
    }

    throw excepcion
  }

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

export async function solicitarExplicacion(
  solicitud: SolicitudExplicacion,
): Promise<{ resultado: ResultadoExplicacionIa; metadata: MetadataProveedorIa }> {
  const datos = await peticionJson('/api/explicar', solicitud)
  const resultado = esquemaRespuestaExplicacion.safeParse(datos)

  if (!resultado.success) {
    throw new Error('La explicación no tuvo el formato esperado')
  }

  return resultado.data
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
