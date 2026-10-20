import type { ContextoChat, MensajeConversacion } from '@lingua/types'

import type { LeccionCompleta } from './lecciones'
import { obtenerEscenarioRoleplay } from './roleplay'

// El modo chat pide entre 6 y 7 intercambios de la persona antes de evaluar,
// como en Busuu. Estos limites se comparten con el servidor para no divergir.
export const MIN_INTERCAMBIOS_CHAT = 6
export const MAX_INTERCAMBIOS_CHAT = 7

// Puntaje minimo del veredicto de la IA para aprobar el chat y pasar a la
// siguiente leccion.
export const UMBRAL_APROBACION_CHAT = 70

const MAX_FRASES = 8
const MAX_LARGO_FRASE = 200

function textoValido(valor: unknown): string | null {
  return typeof valor === 'string' &&
    valor.trim().length > 0 &&
    valor.trim().length <= MAX_LARGO_FRASE
    ? valor.trim()
    : null
}

function fraseDePayload(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') {
    return null
  }

  const directa = textoValido((payload as { coreano?: unknown }).coreano)

  if (directa) {
    return directa
  }

  // Los ejercicios de conversacion (y las lecciones de chat, que usan uno)
  // traen la frase en `apertura`, no en `coreano` directo.
  const apertura = (payload as { apertura?: unknown }).apertura

  if (!apertura || typeof apertura !== 'object') {
    return null
  }

  return textoValido((apertura as { coreano?: unknown }).coreano)
}

// Las lecciones de chat son lecciones dedicadas de un solo ejercicio de
// conversacion que se resuelven conversando con la IA, sin ejercicios previos.
export function esLeccionChat(leccion: Pick<LeccionCompleta, 'tipo'>): boolean {
  return leccion.tipo === 'chat'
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

// Deriva el escenario del chat a partir del contexto real de la leccion. En
// las lecciones de chat el escenario viene del ejercicio de conversacion
// (tema en el titulo y apertura como frase conocida); en las demas, de las
// frases de sus ejercicios.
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

  const escenario = obtenerEscenarioRoleplay(leccion.slug)

  if (escenario) {
    contexto.rol = escenario.rol
    contexto.objetivo = escenario.objetivo
    contexto.rubrica = escenario.rubrica
    contexto.turnos = escenario.turnos
  }

  return contexto
}
