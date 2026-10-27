import type { ContextoChat, MensajeConversacion, NivelCEFR } from '@lingua/types'

import type { LeccionCompleta } from './lecciones'
import { obtenerEscenarioRoleplay } from './roleplay'

// Limites de los ejercicios de conversacion de las lecciones estandar. La
// leccion dedicada de chat usa limitesChat, que baja la sesion por nivel.
export const MIN_INTERCAMBIOS_CHAT = 6
export const MAX_INTERCAMBIOS_CHAT = 7

// Intercambios que pide el chat segun el nivel: menos turnos en los niveles
// bajos para que la persona no se quede sin ideas. A0 no tiene lecciones de
// chat, asi que usa el tramo de A1 como respaldo.
export function limitesChat(nivel: NivelCEFR): { min: number; max: number } {
  if (nivel === 'A1' || nivel === 'A0') {
    return { min: 3, max: 4 }
  }

  if (nivel === 'A2' || nivel === 'B1' || nivel === 'B2') {
    return { min: 4, max: 5 }
  }

  return { min: 5, max: 6 }
}

// Puntaje minimo del veredicto de la IA para aprobar el chat y pasar a la
// siguiente leccion.
export const UMBRAL_APROBACION_CHAT = 70

const MAX_FRASES = 8
const MAX_LARGO_FRASE = 200
const MAX_LARGO_TEMA = 200
const MAX_LARGO_SITUACION = 300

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
  let tema: string | undefined
  let situacion: string | undefined

  for (const ejercicio of leccion.ejercicios) {
    if (ejercicio.tipo === 'conversacion') {
      const temaDelPayload = ejercicio.payload.tema.trim()

      if (!tema && temaDelPayload.length > 0 && temaDelPayload.length <= MAX_LARGO_TEMA) {
        tema = temaDelPayload
      }

      const situacionDelPayload = ejercicio.payload.situacion?.trim()

      if (!situacion && situacionDelPayload && situacionDelPayload.length <= MAX_LARGO_SITUACION) {
        situacion = situacionDelPayload
      }
    }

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

  if (tema) {
    contexto.tema = tema
  }

  if (situacion) {
    contexto.situacion = situacion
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
  }

  // El catalogo de roleplay fija turnos fijos para todas las lecciones; el
  // maximo del nivel manda para que el prompt no pida mas de la cuenta.
  contexto.turnos = limitesChat(leccion.nivelCefr).max

  return contexto
}
