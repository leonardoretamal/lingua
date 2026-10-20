import { z } from 'zod'

// Preferencias de estudio ampliadas con el plan semanal. Se mantienen en un
// archivo propio para no acoplar la ruta a los esquemas de progreso que usa el
// resto del reproductor.
export const esquemaDiasEstudio = z
  .array(z.number().int().min(1).max(7))
  .min(1)
  .max(7)
  .refine((dias) => new Set(dias).size === dias.length, {
    message: 'Los días de estudio no se pueden repetir',
  })

export const esquemaMinutosSesion = z.union([
  z.literal(5),
  z.literal(10),
  z.literal(15),
  z.literal(20),
])

export const esquemaSolicitudPreferenciasAmpliada = z.object({
  metaDiariaMinutos: z.union([z.literal(5), z.literal(10), z.literal(15)]).optional(),
  modoGramaticaProfunda: z.boolean().optional(),
  diasEstudio: esquemaDiasEstudio.optional(),
  minutosSesion: esquemaMinutosSesion.optional(),
})

export const esquemaRespuestaPreferenciasAmpliada = z.object({
  metaDiariaMinutos: z.union([z.literal(5), z.literal(10), z.literal(15)]),
  modoGramaticaProfunda: z.boolean(),
  diasEstudio: esquemaDiasEstudio,
  minutosSesion: esquemaMinutosSesion,
})

export type SolicitudPreferenciasAmpliada = z.infer<typeof esquemaSolicitudPreferenciasAmpliada>
export type RespuestaPreferenciasAmpliada = z.infer<typeof esquemaRespuestaPreferenciasAmpliada>
