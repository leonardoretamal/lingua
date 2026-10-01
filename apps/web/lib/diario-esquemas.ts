import { z } from 'zod'

import { esquemaMensajeAclaracion, esquemaMetadataProveedorIa } from './ia/esquemas'
import { esquemaResumenProgreso } from './progreso-esquemas'

export const esquemaSolicitudDiario = z.object({
  texto: z.string().trim().min(1).max(500),
})

export const esquemaEntradaDiario = z.object({
  id: z.uuid(),
  contenido: z.string(),
  correccion: z.string().nullable(),
  retroalimentacion: z.string().nullable(),
  traduccion: z.string().nullable(),
  puntaje: z.number().int().nullable(),
  aclaraciones: z.array(esquemaMensajeAclaracion),
  creadoEn: z.string(),
})

export const esquemaRespuestaDiario = z.object({
  entrada: esquemaEntradaDiario,
  metadata: esquemaMetadataProveedorIa.nullable(),
  resumen: esquemaResumenProgreso.nullable(),
  yaExistia: z.boolean(),
})

export const esquemaRespuestaListaDiario = z.object({
  entradas: z.array(esquemaEntradaDiario),
  siguienteCursor: z.string().nullable(),
})

export type SolicitudDiario = z.infer<typeof esquemaSolicitudDiario>
export type EntradaDiario = z.infer<typeof esquemaEntradaDiario>
export type RespuestaDiario = z.infer<typeof esquemaRespuestaDiario>
export type RespuestaListaDiario = z.infer<typeof esquemaRespuestaListaDiario>
