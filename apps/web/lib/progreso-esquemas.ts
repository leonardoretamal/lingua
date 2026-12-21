import type { ValorEjercicio } from '@lingua/types'
import { z } from 'zod'

// Respuestas del cliente para los ejercicios cuya correccion es local. El
// servidor las usa para recalcular el puntaje con los mismos correctores que el
// navegador, en lugar de confiar en el numero que este le envia.
export const esquemaValorEjercicio: z.ZodType<ValorEjercicio> = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('opcion'),
    indice: z.number().int().min(0),
  }),
  z.object({
    tipo: z.literal('orden'),
    palabras: z.array(z.string().min(1).max(100)).max(50),
  }),
  z.object({
    tipo: z.literal('pares'),
    coincidencias: z.array(z.string().min(1).max(100)).max(100),
    intentosFallidos: z.number().int().min(0),
  }),
  z.object({
    tipo: z.literal('texto'),
    texto: z.string().max(500),
  }),
  z.object({
    tipo: z.literal('voz'),
    transcripcion: z.string().max(500),
  }),
  z.object({
    tipo: z.literal('test'),
    respuestas: z
      .array(
        z.object({
          preguntaId: z.string().min(1).max(100),
          respuesta: z.string().max(500),
        }),
      )
      .max(100),
  }),
  z.object({
    tipo: z.literal('highlighter'),
    seleccion: z.array(z.string().min(1).max(200)).max(20),
  }),
  z.object({
    tipo: z.literal('verdadero-falso'),
    respuestas: z
      .array(
        z.object({
          id: z.string().min(1).max(100),
          valor: z.boolean(),
        }),
      )
      .max(20),
  }),
])

// Los ejercicios locales y los de voz envian `valor` y el servidor recalcula.
// Los que se corrigen con IA no se pueden recomputar en el servidor, asi que
// envian `puntaje` y `correcto` (el alcance de la opcion 2 del issue #12).
const esquemaResultadoProgresoRespondido = z.union([
  z.object({
    ejercicioId: z.uuid(),
    valor: esquemaValorEjercicio,
  }),
  z.object({
    ejercicioId: z.uuid(),
    puntaje: z.number().int().min(0).max(100),
    correcto: z.boolean(),
  }),
])

export const esquemaResultadoProgreso = z.union([
  ...esquemaResultadoProgresoRespondido.options,
  z.object({
    ejercicioId: z.uuid(),
    omitido: z.literal(true),
  }),
])

export const esquemaSolicitudProgreso = z.discriminatedUnion('modo', [
  z.object({
    modo: z.literal('leccion'),
    leccionSlug: z.string().min(1).max(200),
    resultados: z.array(esquemaResultadoProgreso).min(1).max(50),
  }),
  z.object({
    modo: z.literal('repaso'),
    resultados: z.array(esquemaResultadoProgresoRespondido).min(1).max(50),
  }),
  z.object({
    modo: z.literal('chat'),
    leccionSlug: z.string().min(1).max(200),
    puntaje: z.number().int().min(0).max(100),
  }),
  z.object({
    modo: z.literal('llamada'),
    leccionSlug: z.string().min(1).max(200),
    puntaje: z.number().int().min(0).max(100),
  }),
])

export const esquemaLogroDesbloqueado = z.object({
  slug: z.string(),
  nombre: z.string(),
  descripcion: z.string().nullable(),
})

export const esquemaResumenProgreso = z.object({
  xpGanado: z.number().int(),
  xpTotal: z.number().int(),
  nivel: z.number().int(),
  racha: z.number().int(),
  congeladaUsada: z.boolean().optional(),
  tarjetasActualizadas: z.number().int(),
  logros: z.array(esquemaLogroDesbloqueado),
})

export const esquemaRespuestaProgreso = z.object({ resumen: esquemaResumenProgreso })

export const esquemaMetaDiaria = z.union([z.literal(5), z.literal(10), z.literal(15)])

export const esquemaSolicitudPreferencias = z.object({
  metaDiariaMinutos: esquemaMetaDiaria,
  modoGramaticaProfunda: z.boolean(),
})

export const esquemaRespuestaPreferencias = z.object({
  metaDiariaMinutos: esquemaMetaDiaria,
  modoGramaticaProfunda: z.boolean(),
})

export type ResultadoEjercicioProgreso = z.infer<typeof esquemaResultadoProgreso>
export type LogroDesbloqueado = z.infer<typeof esquemaLogroDesbloqueado>
export type ResumenProgreso = z.infer<typeof esquemaResumenProgreso>
export type SolicitudProgreso = z.infer<typeof esquemaSolicitudProgreso>
export type SolicitudPreferencias = z.infer<typeof esquemaSolicitudPreferencias>
