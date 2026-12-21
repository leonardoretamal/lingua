import { z } from 'zod'

function esFechaCalendarioValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false
  }

  const [anio, mes, dia] = valor.split('-').map(Number)

  if (anio === undefined || mes === undefined || dia === undefined) {
    return false
  }

  const fecha = new Date(Date.UTC(anio, mes - 1, dia))
  fecha.setUTCFullYear(anio)

  return (
    fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia
  )
}

export const esquemaFechaCalendario = z.string().refine(esFechaCalendarioValida, {
  message: 'La fecha debe tener el formato AAAA-MM-DD y ser una fecha válida',
})

export const esquemaMisionProteccion = z.object({
  id: z.enum(['leccion', 'repaso', 'meta', 'reto', 'constancia']),
  nombre: z.string().min(1),
  descripcion: z.string().min(1),
  puntos: z.number().int().positive(),
  periodo: z.enum(['diaria', 'semanal']),
  completada: z.boolean(),
})

export const esquemaProximoFinDeSemana = z.object({
  sabado: esquemaFechaCalendario,
  domingo: esquemaFechaCalendario,
  protegido: z.boolean(),
  etiqueta: z.string().min(1),
})

export const esquemaResumenProteccionRacha = z.object({
  racha: z.number().int().min(0),
  puntos: z.number().int().min(0),
  costoFinDeSemana: z.number().int().positive(),
  faltanPuntos: z.number().int().min(0),
  puedeCanjear: z.boolean(),
  porcentajeAlCosto: z.number().int().min(0).max(100),
  congeladasAutomaticas: z.number().int().min(0),
  congeladasPorMes: z.number().int().positive(),
  zonaHoraria: z.string().min(1),
  misiones: z.array(esquemaMisionProteccion),
  proximaMision: esquemaMisionProteccion.nullable(),
  proximoFinDeSemana: esquemaProximoFinDeSemana,
})

export const esquemaSolicitudProtegerRacha = z.object({
  sabado: esquemaFechaCalendario,
})

export const esquemaRespuestaProtegerRacha = z.object({
  resumen: esquemaResumenProteccionRacha,
})

export type SolicitudProtegerRacha = z.infer<typeof esquemaSolicitudProtegerRacha>
export type RespuestaProtegerRacha = z.infer<typeof esquemaRespuestaProtegerRacha>
export type ResumenProteccionRacha = z.infer<typeof esquemaResumenProteccionRacha>
export type MisionProteccion = z.infer<typeof esquemaMisionProteccion>
