import { z } from 'zod'

import { esquemaLogroDesbloqueado } from './progreso-esquemas'

export const esquemaRespuestaProfunda = z.object({
  preguntaId: z.string().min(1).max(160),
  indice: z.number().int().min(0).max(10),
})

export const esquemaSolicitudPracticaProfunda = z.object({
  slug: z.string().min(1).max(120),
  respuestas: z
    .array(esquemaRespuestaProfunda)
    .min(1)
    .max(5)
    .refine(
      (respuestas) => new Set(respuestas.map((item) => item.preguntaId)).size === respuestas.length,
      {
        message: 'No se pueden repetir respuestas para la misma pregunta',
      },
    ),
})

export const esquemaDetalleRespuestaProfunda = z.object({
  preguntaId: z.string(),
  coreano: z.string(),
  romanizacion: z.string(),
  traduccion: z.string(),
  elegida: z.string().nullable(),
  correcta: z.boolean(),
  explicacion: z.string(),
})

export const esquemaRespuestaPracticaProfunda = z.object({
  puntaje: z.number().int().min(0).max(100),
  correctas: z.number().int().min(0),
  total: z.number().int().min(1),
  xpGanado: z.number().int().min(0),
  xpTotal: z.number().int().min(0),
  nivel: z.number().int().min(1),
  racha: z.number().int().min(0),
  logros: z.array(esquemaLogroDesbloqueado),
  xpYaOtorgado: z.boolean(),
  detalle: z.array(esquemaDetalleRespuestaProfunda).min(1),
})

export type SolicitudPracticaProfunda = z.infer<typeof esquemaSolicitudPracticaProfunda>
export type RespuestaPracticaProfunda = z.infer<typeof esquemaRespuestaPracticaProfunda>
