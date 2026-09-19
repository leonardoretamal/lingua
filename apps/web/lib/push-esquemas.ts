import { z } from 'zod'

export const esquemaZonaHoraria = z
  .string()
  .min(1)
  .max(64)
  .refine(
    (valor) => {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: valor })
        return true
      } catch {
        return false
      }
    },
    { message: 'La zona horaria no es válida' },
  )

export const esquemaSuscripcionPush = z.object({
  endpoint: z.url(),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
})

export const esquemaSolicitudSuscripcion = z.object({
  suscripcion: esquemaSuscripcionPush,
  hora: z.number().int().min(0).max(23),
  zonaHoraria: esquemaZonaHoraria,
})

export const esquemaSolicitudDesuscripcion = z.object({
  endpoint: z.url(),
})

export const esquemaSolicitudPreferenciasRecordatorio = z.object({
  habilitado: z.boolean(),
  hora: z.number().int().min(0).max(23),
  zonaHoraria: esquemaZonaHoraria,
})

export type SuscripcionPush = z.infer<typeof esquemaSuscripcionPush>
export type SolicitudSuscripcion = z.infer<typeof esquemaSolicitudSuscripcion>
export type SolicitudDesuscripcion = z.infer<typeof esquemaSolicitudDesuscripcion>
export type SolicitudPreferenciasRecordatorio = z.infer<
  typeof esquemaSolicitudPreferenciasRecordatorio
>
