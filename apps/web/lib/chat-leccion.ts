import type { ContextoChat, MensajeConversacion, NivelCEFR } from '@lingua/types'

import type { LeccionCompleta } from './lecciones'
import { obtenerEscenarioRoleplay } from './roleplay'

// Tope duro del chat: la misma cantidad de intercambios en todas las lecciones,
// unidades y niveles. El minimo tambien es 3 porque la evaluacion de la IA
// necesita al menos tres turnos para juzgar la coherencia, y el maximo es 3
// porque la persona pidio sesiones cortas. El nivel ya no cambia el numero de
// turnos: solo cambia la complejidad del coreano (restriccionNivel).
export const MIN_INTERCAMBIOS_CHAT = 3
export const MAX_INTERCAMBIOS_CHAT = 3

// Tope de intercambios por nivel. Hoy es 3 en todos (la persona pidio sesiones
// cortas y la evaluacion de la IA necesita al menos tres turnos); la tabla deja
// el ajuste por banda en un solo lugar y el Math.min impide pasar del tope duro.
const MAX_INTERCAMBIOS_POR_NIVEL: Record<NivelCEFR, number> = {
  A0: 3,
  A1: 3,
  A2: 3,
  B1: 3,
  B2: 3,
  C1: 3,
  C2: 3,
}

// Intercambios que pide el chat. El tope es el mismo de A0 a C2.
export function limitesChat(nivel: NivelCEFR): { min: number; max: number } {
  const max = Math.min(MAX_INTERCAMBIOS_POR_NIVEL[nivel], MAX_INTERCAMBIOS_CHAT)

  return { min: Math.min(MIN_INTERCAMBIOS_CHAT, max), max }
}

// Texto visible del chat dedicado: "3 veces" cuando el rango es fijo y
// "3 o 4 veces" cuando el minimo y el maximo difieren.
export function textoIntercambios(min: number, max: number): string {
  return min === max ? `${min} veces` : `${min} o ${max} veces`
}

// Tope de la conversacion libre de los ejercicios de leccion. Un seed viejo
// puede traer `minimoIntercambios` mayor; el codigo nunca debe mostrar ni pedir
// mas de 3 respuestas.
export const MAX_INTERCAMBIOS_CONVERSACION = 3

// Normaliza el minimo que llega del contenido: entero entre 1 y el tope duro,
// con 3 por defecto cuando falta o no es un numero valido.
export function limiteIntercambiosConversacion(minimo?: number): number {
  if (typeof minimo !== 'number' || !Number.isFinite(minimo)) {
    return MAX_INTERCAMBIOS_CONVERSACION
  }

  const entero = Math.trunc(minimo)

  if (entero < 1) {
    return 1
  }

  return Math.min(entero, MAX_INTERCAMBIOS_CONVERSACION)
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
    leccionSlug: leccion.slug,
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
