import { z } from 'zod'

import { esquemaMetadataProveedorIa } from './ia/esquemas'
import { esquemaResumenProgreso } from './progreso-esquemas'
import { FORMATOS_RETO } from './reto-normalizacion'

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
  reglaFormula: z.string(),
  formato: z.enum(FORMATOS_RETO),
  consigna: z.string(),
  oraciones: z.array(esquemaOracionReto),
  puntaje: z.number().int().nullable(),
  resumen: z.string().nullable(),
})

export const esquemaSolicitudReto = z.object({
  oraciones: z.array(z.string().trim().min(1).max(200)).length(5),
})

export const esquemaRespuestaReto = z.object({ reto: esquemaReto.nullable() })

export const esquemaRespuestaEnvioReto = z.object({
  reto: esquemaReto,
  metadata: esquemaMetadataProveedorIa.nullable(),
  resumen: esquemaResumenProgreso.nullable(),
})

export type OracionReto = z.infer<typeof esquemaOracionReto>
export type Reto = z.infer<typeof esquemaReto>
export type RespuestaEnvioReto = z.infer<typeof esquemaRespuestaEnvioReto>
