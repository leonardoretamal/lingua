import { analyticsEvents } from '@lingua/db'
import { z } from 'zod'

import { obtenerBaseDeDatos } from './base-de-datos'
import { isFeatureEnabled } from './feature-flags'
import { registrar } from './registro'

export const BANDERA_ANALYTICS = 'analytics'

export const esquemaEvento = z.discriminatedUnion('nombre', [
  z.object({ nombre: z.literal('registro') }),
  z.object({ nombre: z.literal('inicio_sesion') }),
  z.object({
    nombre: z.literal('leccion_completada'),
    propiedades: z.object({
      leccionSlug: z.string().min(1),
      xpGanado: z.number().int().min(0),
    }),
  }),
  z.object({
    nombre: z.literal('repaso_completado'),
    propiedades: z.object({ tarjetas: z.number().int().min(0) }),
  }),
  z.object({
    nombre: z.literal('diario_creado'),
    propiedades: z.object({ puntaje: z.number().int().min(0).max(100) }),
  }),
  z.object({
    nombre: z.literal('reto_completado'),
    propiedades: z.object({
      puntaje: z.number().int().min(0).max(100),
      xpGanado: z.number().int().min(0),
    }),
  }),
  z.object({
    nombre: z.literal('preferencias_cambiadas'),
    propiedades: z.object({
      metaDiariaMinutos: z.number().int().min(1),
      modoGramaticaProfunda: z.boolean(),
      diasEstudio: z.string().optional(),
      minutosSesion: z.number().int().min(1).optional(),
    }),
  }),
  z.object({
    nombre: z.literal('audio_iniciado'),
    propiedades: z.object({ leccionSlug: z.string().min(1) }),
  }),
  z.object({
    nombre: z.literal('llamada_iniciada'),
    propiedades: z.object({ unidadTitulo: z.string().min(1) }),
  }),
])

export type EventoAnalitica = z.infer<typeof esquemaEvento>

export const esquemaEventoCliente = z.discriminatedUnion('nombre', [
  z.object({
    nombre: z.literal('audio_iniciado'),
    propiedades: z.object({ leccionSlug: z.string().min(1) }),
  }),
  z.object({
    nombre: z.literal('llamada_iniciada'),
    propiedades: z.object({ unidadTitulo: z.string().min(1) }),
  }),
])

interface EntradaEvento {
  userId?: string | null
  evento: EventoAnalitica
}

export async function registrarEvento({ userId, evento }: EntradaEvento): Promise<void> {
  try {
    if (!(await isFeatureEnabled(BANDERA_ANALYTICS))) {
      return
    }

    await obtenerBaseDeDatos()
      .insert(analyticsEvents)
      .values({
        userId: userId ?? null,
        name: evento.nombre,
        properties: 'propiedades' in evento ? { ...evento.propiedades } : {},
      })
  } catch (excepcion) {
    registrar('error', {
      evento: 'error_analytics',
      datos: {
        nombreEvento: evento.nombre,
        mensaje: excepcion instanceof Error ? excepcion.message : 'error desconocido',
      },
    })
  }
}
