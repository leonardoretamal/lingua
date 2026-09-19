import { z } from 'zod'

export const esquemaResultadoProgreso = z.object({
  ejercicioId: z.uuid(),
  puntaje: z.number().int().min(0).max(100),
  correcto: z.boolean(),
})

export const esquemaSolicitudProgreso = z.discriminatedUnion('modo', [
  z.object({
    modo: z.literal('leccion'),
    leccionSlug: z.string().min(1).max(200),
    resultados: z.array(esquemaResultadoProgreso).min(1).max(50),
  }),
  z.object({
    modo: z.literal('repaso'),
    resultados: z.array(esquemaResultadoProgreso).min(1).max(50),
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
