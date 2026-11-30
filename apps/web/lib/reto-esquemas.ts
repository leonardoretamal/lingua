import { z } from 'zod'

import { esquemaMetadataProveedorIa } from './ia/esquemas'
import { esquemaResumenProgreso } from './progreso-esquemas'
import { FORMATOS_RETO } from './reto-normalizacion'

export const META_DOMINIO_RETO = 5

const PUNTUACION_REPETIDA = /([!?.,;:¡¿。！？，、])\1+/gu

// Normaliza la respuesta antes de gastar una llamada de IA: NFC, espacios
// colapsados y puntuación repetida reducida. No juzga el contenido, solo
// deja limpio lo que la persona escribió.
export function normalizarRespuestaReto(texto: string): string {
  return texto.normalize('NFC').replace(/\s+/gu, ' ').trim().replace(PUNTUACION_REPETIDA, '$1')
}

function claveRespuestaReto(texto: string): string {
  return normalizarRespuestaReto(texto)
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLocaleLowerCase('es')
}

// Devuelve un motivo por respuesta cuando el problema es estructural: vacía,
// de una sola letra o repetida en la misma lista. El contenido lo evalúa la IA.
export function validarRespuestasReto(respuestas: string[]): (string | null)[] {
  const claves = respuestas.map(claveRespuestaReto)

  return respuestas.map((respuesta, indice) => {
    const normalizada = normalizarRespuestaReto(respuesta)

    if (normalizada.length === 0) {
      return 'Escribe una respuesta.'
    }

    const clave = claves[indice] ?? ''

    if ([...clave].length <= 1) {
      return 'Escribe una respuesta con más de una letra.'
    }

    const repetida = claves.some(
      (otra, posicion) => posicion !== indice && otra.length > 0 && otra === clave,
    )

    if (repetida) {
      return 'Esta respuesta repite otra de la lista. Cambia una de las dos.'
    }

    return null
  })
}

export const esquemaDominioReto = z.object({
  dominadas: z.number().int().min(0).max(META_DOMINIO_RETO),
  meta: z.number().int().positive(),
  constanciaSemanas: z.number().int().min(0),
})

export const esquemaOracionReto = z.object({
  texto: z.string(),
  correcto: z.boolean(),
  puntaje: z.number().int(),
  feedback: z.string(),
})

export const esquemaReto = z.object({
  semana: z.string(),
  estado: z.enum(['pendiente', 'completado']),
  reglaNombre: z.string(),
  reglaSlug: z.string().default(''),
  reglaFormula: z.string(),
  formato: z.enum(FORMATOS_RETO),
  consigna: z.string(),
  oraciones: z.array(esquemaOracionReto),
  puntaje: z.number().int().nullable(),
  resumen: z.string().nullable(),
  dominio: esquemaDominioReto.default({
    dominadas: 0,
    meta: META_DOMINIO_RETO,
    constanciaSemanas: 0,
  }),
})

export const esquemaSolicitudReto = z
  .object({ oraciones: z.array(z.string().max(200)).length(5) })
  .superRefine((valor, contexto) => {
    const motivos = validarRespuestasReto(valor.oraciones)

    motivos.forEach((motivo, indice) => {
      if (motivo) {
        contexto.addIssue({ code: 'custom', path: ['oraciones', indice], message: motivo })
      }
    })
  })

export const esquemaRespuestaReto = z.object({ reto: esquemaReto.nullable() })

export const esquemaRespuestaEnvioReto = z.object({
  reto: esquemaReto,
  metadata: esquemaMetadataProveedorIa.nullable(),
  resumen: esquemaResumenProgreso.nullable(),
})

export type DominioReto = z.infer<typeof esquemaDominioReto>
export type OracionReto = z.infer<typeof esquemaOracionReto>
export type Reto = z.infer<typeof esquemaReto>
export type RespuestaEnvioReto = z.infer<typeof esquemaRespuestaEnvioReto>
