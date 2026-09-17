import type {
  EjemploGramatica,
  PayloadEmparejar,
  PayloadOpcionMultiple,
  PayloadOrdenarPalabras,
  PayloadPresentacion,
  ReglaGramatical,
} from '@lingua/types'
import { z } from 'zod'

export const esquemaPresentacion: z.ZodType<PayloadPresentacion> = z.object({
  coreano: z.string().min(1),
  romanizacion: z.string().min(1),
  traduccion: z.string().min(1),
  nota: z.string().optional(),
  formalidad: z.enum(['formal', 'informal', 'a-un-mayor', 'a-un-amigo']).optional(),
  audioUrl: z.string().optional(),
})

export const esquemaOpcionMultiple: z.ZodType<PayloadOpcionMultiple> = z
  .object({
    coreano: z.string().min(1),
    romanizacion: z.string().optional(),
    opciones: z.array(z.string().min(1)).min(2),
    indiceCorrecto: z.number().int().min(0),
    explicacion: z.string().optional(),
    audioUrl: z.string().optional(),
  })
  .refine((datos) => datos.indiceCorrecto < datos.opciones.length, {
    message: 'indiceCorrecto fuera del rango de opciones',
    path: ['indiceCorrecto'],
  })

export const esquemaOrdenarPalabras: z.ZodType<PayloadOrdenarPalabras> = z.object({
  traduccion: z.string().min(1),
  palabras: z.array(z.string().min(1)).min(2),
  oracionCorrecta: z.string().min(1),
  explicacion: z.string().optional(),
  audioUrl: z.string().optional(),
})

export const esquemaEmparejar: z.ZodType<PayloadEmparejar> = z.object({
  pares: z
    .array(
      z.object({
        id: z.string().min(1),
        coreano: z.string().min(1),
        romanizacion: z.string().optional(),
        espanol: z.string().min(1),
      }),
    )
    .min(2),
  explicacion: z.string().optional(),
})

export const esquemaEjemploGramatica: z.ZodType<EjemploGramatica> = z.object({
  coreano: z.string().min(1),
  romanizacion: z.string().min(1),
  traduccion: z.string().min(1),
  audioUrl: z.string().optional(),
})

export const esquemaReglaGramatical: z.ZodType<ReglaGramatical> = z.object({
  nombre: z.string().min(1),
  formula: z.string().min(1),
  ejemplos: z.array(esquemaEjemploGramatica).min(1),
  excepciones: z.array(z.string()),
  comparacionEs: z.string().optional(),
  etimologia: z.string().optional(),
})
