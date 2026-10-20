import { INTENCIONES_LECCION, TIPOS_LECCION } from '@lingua/types'
import { z } from 'zod'

import {
  esquemaCompletarHueco,
  esquemaConstruirOracion,
  esquemaConversacion,
  esquemaDetectarError,
  esquemaDictado,
  esquemaEjemploGramatica,
  esquemaEmparejar,
  esquemaEscribirCoreano,
  esquemaGramatica,
  esquemaHighlighter,
  esquemaLectura,
  esquemaLlamada,
  esquemaOpcionMultiple,
  esquemaOrdenarPalabras,
  esquemaPresentacion,
  esquemaPronunciar,
  esquemaTestMixto,
  esquemaVerdaderoFalso,
} from './payloads'

const CAMPOS_BASE = {
  orden: z.number().int().min(1),
  difficulty: z.number().int().min(1).max(5).optional(),
  formality: z.enum(['formal', 'informal', 'a_mayor', 'a_amigo']).optional(),
}

export const esquemaEjercicioContenido = z.discriminatedUnion('tipo', [
  z.object({ ...CAMPOS_BASE, tipo: z.literal('presentacion'), payload: esquemaPresentacion }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('escuchar-elegir'), payload: esquemaOpcionMultiple }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('leer-elegir'), payload: esquemaOpcionMultiple }),
  z.object({
    ...CAMPOS_BASE,
    tipo: z.literal('ordenar-palabras'),
    payload: esquemaOrdenarPalabras,
  }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('emparejar'), payload: esquemaEmparejar }),
  z.object({
    ...CAMPOS_BASE,
    tipo: z.literal('escribir-coreano'),
    payload: esquemaEscribirCoreano,
  }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('completar-hueco'), payload: esquemaCompletarHueco }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('pronunciar'), payload: esquemaPronunciar }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('dictado'), payload: esquemaDictado }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('conversacion'), payload: esquemaConversacion }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('test-mixto'), payload: esquemaTestMixto }),
  z.object({
    ...CAMPOS_BASE,
    tipo: z.literal('construir-oracion'),
    payload: esquemaConstruirOracion,
  }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('detectar-error'), payload: esquemaDetectarError }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('lectura'), payload: esquemaLectura }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('gramatica'), payload: esquemaGramatica }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('llamada'), payload: esquemaLlamada }),
  z.object({ ...CAMPOS_BASE, tipo: z.literal('highlighter'), payload: esquemaHighlighter }),
  z.object({
    ...CAMPOS_BASE,
    tipo: z.literal('true-false'),
    payload: esquemaVerdaderoFalso,
  }),
])

export const esquemaLeccionContenido = z.object({
  slug: z.string().min(1).max(100),
  titulo: z.string().min(1).max(200),
  dificultad: z.number().int().min(1).max(5),
  orden: z.number().int().min(0),
  tipo: z.enum(TIPOS_LECCION).default('estandar'),
  // Cada leccion declara una sola intencion pedagogica. Es obligatoria: el
  // validador de contenido falla si falta.
  intencion: z.enum(INTENCIONES_LECCION),
  // Duracion estimada en minutos, usada por la tarjeta y el plan diario.
  duracionMinutos: z.number().int().min(1).max(30),
  // Las lecciones de chat y de llamada no ensenan gramatica, asi que no enlazan regla.
  reglaSlug: z.string().min(1).max(100).optional(),
  ejercicios: z.array(esquemaEjercicioContenido).min(1).max(30),
})

const NIVELES_CONTENIDO = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const

export const esquemaUnidadContenido = z.object({
  slug: z.string().min(1).max(100),
  titulo: z.string().min(1).max(200),
  descripcion: z.string().max(500).optional(),
  cefrLevel: z.enum(NIVELES_CONTENIDO),
  topikLevel: z.number().int().min(0).max(6),
  orden: z.number().int().min(0),
})

export const esquemaCursoContenido = z.object({
  slug: z.string().min(1).max(100),
  titulo: z.string().min(1).max(200),
  descripcion: z.string().max(500).optional(),
  sourceLanguage: z.enum(['es', 'ko', 'ja', 'pt']),
  targetLanguage: z.enum(['es', 'ko', 'ja', 'pt']),
  targetLevel: z.enum(NIVELES_CONTENIDO),
  unidades: z.array(esquemaUnidadContenido).min(1),
})

export const esquemaLeccionesContenido = z.object({
  cursoSlug: z.string().min(1).max(100),
  unidadSlug: z.string().min(1).max(100),
  lecciones: z.array(esquemaLeccionContenido).min(1),
})

export const esquemaReglaContenido = z.object({
  slug: z.string().min(1).max(100),
  nombre: z.string().min(1).max(200),
  cefrLevel: z.enum(NIVELES_CONTENIDO),
  formula: z.string().min(1).max(300),
  ejemplos: z.array(esquemaEjemploGramatica).min(3).max(5),
  excepciones: z.array(z.string().max(300)),
  comparacionEs: z.string().max(1000).optional(),
  comparacionEn: z.string().max(1000).optional(),
  comparacionZh: z.string().max(1000).optional(),
  ejemplosAvanzados: z.array(esquemaEjemploGramatica).max(5).optional(),
  etimologia: z.string().max(1000).optional(),
  orden: z.number().int().min(0),
})

export type CursoContenido = z.infer<typeof esquemaCursoContenido>
export type LeccionesContenido = z.infer<typeof esquemaLeccionesContenido>
export type ReglaContenido = z.infer<typeof esquemaReglaContenido>
