import type { ContextoChat, MensajeConversacion } from '@lingua/types'

import type { LeccionCompleta } from './lecciones'

// El modo chat pide entre 4 y 5 intercambios de la persona antes de evaluar,
// como en Busuu. Estos limites se comparten con el servidor para no divergir.
export const MIN_INTERCAMBIOS_CHAT = 4
export const MAX_INTERCAMBIOS_CHAT = 5

// Puntaje minimo del veredicto de la IA para aprobar el chat y pasar a la
// siguiente leccion.
export const UMBRAL_APROBACION_CHAT = 70

const MAX_FRASES = 8

function fraseDePayload(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') {
    return null
  }

  const coreano = (payload as { coreano?: unknown }).coreano

  return typeof coreano === 'string' && coreano.trim().length > 0 ? coreano.trim() : null
}

export function contarIntercambiosChat(mensajes: { rol: 'usuario' | 'asistente' }[]): number {
  return mensajes.filter((mensaje) => mensaje.rol === 'usuario').length
}

export function historialParaChat(mensajes: MensajeConversacion[]): MensajeConversacion[] {
  return mensajes.map((mensaje) => ({
    rol: mensaje.rol,
    coreano: mensaje.coreano,
    romanizacion: mensaje.romanizacion,
    traduccion: mensaje.traduccion,
  }))
}

// Deriva el escenario del chat a partir del contexto real de la leccion. Asi el
// modo sirve para cualquier leccion de cualquier unidad y nivel sin sembrar
// contenido de chat por leccion.
export function construirContextoChat(leccion: LeccionCompleta): ContextoChat {
  const frases: string[] = []

  for (const ejercicio of leccion.ejercicios) {
    const frase = fraseDePayload(ejercicio.payload)

    if (frase && !frases.includes(frase)) {
      frases.push(frase)
    }

    if (frases.length >= MAX_FRASES) {
      break
    }
  }

  const contexto: ContextoChat = {
    tituloLeccion: leccion.titulo,
    unidadTitulo: leccion.unidadTitulo,
    nivel: leccion.nivelCefr,
  }

  if (leccion.regla) {
    contexto.reglaNombre = leccion.regla.nombre
    contexto.reglaFormula = leccion.regla.formula
  }

  if (frases.length > 0) {
    contexto.frases = frases
  }

  return contexto
}
