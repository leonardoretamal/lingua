import type { ContextoLlamadaLeccion, MensajeConversacion, NivelCEFR } from '@lingua/types'

import type { LeccionCompleta } from './lecciones'
import { obtenerEscenarioRoleplay } from './roleplay'

// Limites de los ejercicios de llamada de las lecciones estandar. La leccion
// dedicada de llamada usa limitesLlamada, que baja la sesion por nivel.
export const MIN_INTERCAMBIOS_LLAMADA = 5
export const MAX_INTERCAMBIOS_LLAMADA = 10

// Intercambios que pide la llamada segun el nivel. Al llegar al maximo la
// llamada se cierra sola con el veredicto. A0 no tiene lecciones de llamada,
// asi que usa el tramo de A1 como respaldo.
export function limitesLlamada(nivel: NivelCEFR): { min: number; max: number } {
  if (nivel === 'A1' || nivel === 'A0' || nivel === 'A2') {
    return { min: 3, max: 4 }
  }

  return { min: 4, max: 5 }
}

// Puntaje minimo del veredicto de la IA para aprobar la llamada y pasar a la
// siguiente leccion, igual que en el chat.
export const UMBRAL_APROBACION_LLAMADA = 70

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

  // Los ejercicios de llamada traen la frase en `apertura`, igual que los de
  // conversacion en las lecciones de chat.
  const apertura = (payload as { apertura?: unknown }).apertura

  if (!apertura || typeof apertura !== 'object') {
    return null
  }

  return textoValido((apertura as { coreano?: unknown }).coreano)
}

// Las lecciones de llamada son lecciones dedicadas de un solo ejercicio de
// llamada que se resuelven hablando con la IA, sin ejercicios previos.
export function esLeccionLlamada(leccion: Pick<LeccionCompleta, 'tipo'>): boolean {
  return leccion.tipo === 'llamada'
}

export function contarIntercambiosLlamada(mensajes: { rol: 'usuario' | 'asistente' }[]): number {
  return mensajes.filter((mensaje) => mensaje.rol === 'usuario').length
}

export function historialParaLlamada(mensajes: MensajeConversacion[]): MensajeConversacion[] {
  return mensajes.map((mensaje) => ({
    rol: mensaje.rol,
    coreano: mensaje.coreano,
    romanizacion: mensaje.romanizacion,
    traduccion: mensaje.traduccion,
  }))
}

// Texto plano de la transcripción acumulada de la llamada, para ofrecerla en
// la pantalla de cierre y poder copiarla. Cada línea dice quién habló y qué
// dijo, con la traducción y la corrección cuando la IA las envió.
export function textoTranscripcionLlamada(
  mensajes: {
    rol: 'usuario' | 'asistente'
    coreano: string
    traduccion?: string
    correccion?: string
  }[],
): string {
  return mensajes
    .map((mensaje) => {
      const hablante = mensaje.rol === 'asistente' ? 'La otra persona' : 'Tú'
      const partes = [mensaje.coreano]

      if (mensaje.traduccion) {
        partes.push(mensaje.traduccion)
      }

      if (mensaje.correccion) {
        partes.push(`Corrección: ${mensaje.correccion}`)
      }

      return `${hablante}: ${partes.join(' - ')}`
    })
    .join('\n')
}

// Deriva el escenario de la llamada a partir del contexto real de la leccion:
// el tema especifico viene del ejercicio de llamada y la apertura entra como
// frase conocida.
export function construirContextoLlamadaLeccion(leccion: LeccionCompleta): ContextoLlamadaLeccion {
  const frases: string[] = []
  let tema = leccion.titulo
  let situacion: string | undefined

  for (const ejercicio of leccion.ejercicios) {
    if (ejercicio.tipo === 'llamada') {
      const temaDelPayload = ejercicio.payload.tema.trim()

      if (temaDelPayload.length > 0 && temaDelPayload.length <= MAX_LARGO_TEMA) {
        tema = temaDelPayload
      }

      const situacionDelPayload = ejercicio.payload.situacion?.trim()

      if (situacionDelPayload && situacionDelPayload.length <= MAX_LARGO_SITUACION) {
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

  const contexto: ContextoLlamadaLeccion = {
    leccionSlug: leccion.slug,
    tituloLeccion: leccion.titulo,
    unidadTitulo: leccion.unidadTitulo,
    nivel: leccion.nivelCefr,
    tema,
  }

  if (situacion) {
    contexto.situacion = situacion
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
  contexto.turnos = limitesLlamada(leccion.nivelCefr).max

  return contexto
}
