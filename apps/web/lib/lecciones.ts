import { and, asc, eq, isNull } from 'drizzle-orm'

import {
  esquemaCompletarHueco,
  esquemaConstruirOracion,
  esquemaConversacion,
  esquemaDetectarError,
  esquemaDictado,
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
  esquemaReglaGramatical,
  esquemaTestMixto,
  esquemaVerdaderoFalso,
  courses,
  exercises,
  grammarRules,
  lessonGrammar,
  lessons,
  units,
} from '@lingua/db'
import type {
  NivelCEFR,
  PayloadCompletarHueco,
  PayloadConstruirOracion,
  PayloadConversacion,
  PayloadDetectarError,
  PayloadDictado,
  PayloadEmparejar,
  PayloadEscribirCoreano,
  PayloadGramatica,
  PayloadHighlighter,
  PayloadLectura,
  PayloadLlamada,
  PayloadOpcionMultiple,
  PayloadOrdenarPalabras,
  PayloadPresentacion,
  PayloadPronunciar,
  PayloadTestMixto,
  PayloadVerdaderoFalso,
  ReglaGramatical,
  TipoEjercicio,
  TipoLeccion,
} from '@lingua/types'
import { TIPOS_LECCION } from '@lingua/types'

import { obtenerBaseDeDatos } from './base-de-datos'
import { esChatOLlamadaDeA0 } from './niveles-desbloqueo'

export type EjercicioReproducible =
  | { id: string; tipo: 'presentacion'; orden: number; payload: PayloadPresentacion }
  | { id: string; tipo: 'escuchar-elegir'; orden: number; payload: PayloadOpcionMultiple }
  | { id: string; tipo: 'leer-elegir'; orden: number; payload: PayloadOpcionMultiple }
  | { id: string; tipo: 'ordenar-palabras'; orden: number; payload: PayloadOrdenarPalabras }
  | { id: string; tipo: 'emparejar'; orden: number; payload: PayloadEmparejar }
  | { id: string; tipo: 'escribir-coreano'; orden: number; payload: PayloadEscribirCoreano }
  | { id: string; tipo: 'completar-hueco'; orden: number; payload: PayloadCompletarHueco }
  | { id: string; tipo: 'pronunciar'; orden: number; payload: PayloadPronunciar }
  | { id: string; tipo: 'dictado'; orden: number; payload: PayloadDictado }
  | { id: string; tipo: 'conversacion'; orden: number; payload: PayloadConversacion }
  | { id: string; tipo: 'test-mixto'; orden: number; payload: PayloadTestMixto }
  | { id: string; tipo: 'construir-oracion'; orden: number; payload: PayloadConstruirOracion }
  | { id: string; tipo: 'detectar-error'; orden: number; payload: PayloadDetectarError }
  | { id: string; tipo: 'lectura'; orden: number; payload: PayloadLectura }
  | { id: string; tipo: 'gramatica'; orden: number; payload: PayloadGramatica }
  | { id: string; tipo: 'llamada'; orden: number; payload: PayloadLlamada }
  | { id: string; tipo: 'highlighter'; orden: number; payload: PayloadHighlighter }
  | { id: string; tipo: 'true-false'; orden: number; payload: PayloadVerdaderoFalso }

export interface LeccionSiguiente {
  slug: string
  titulo: string
}

export interface LeccionCompleta {
  id: string
  titulo: string
  slug: string
  dificultad: number
  tipo: TipoLeccion
  intencion: string
  duracionMinutos: number
  nivelCefr: NivelCEFR
  topikLevel: number
  cursoTitulo: string
  unidadTitulo: string
  ejercicios: EjercicioReproducible[]
  regla: ReglaGramatical | null
  siguiente: LeccionSiguiente | null
}

export interface FilaEjercicio {
  id: string
  tipo: TipoEjercicio
  orden: number
  payload: Record<string, unknown>
}

export function construirEjercicio(fila: FilaEjercicio): EjercicioReproducible | null {
  switch (fila.tipo) {
    case 'presentacion':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaPresentacion.parse(fila.payload),
      }
    case 'escuchar-elegir':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaOpcionMultiple.parse(fila.payload),
      }
    case 'leer-elegir':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaOpcionMultiple.parse(fila.payload),
      }
    case 'ordenar-palabras':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaOrdenarPalabras.parse(fila.payload),
      }
    case 'emparejar':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaEmparejar.parse(fila.payload),
      }
    case 'escribir-coreano':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaEscribirCoreano.parse(fila.payload),
      }
    case 'completar-hueco':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaCompletarHueco.parse(fila.payload),
      }
    case 'pronunciar':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaPronunciar.parse(fila.payload),
      }
    case 'dictado':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaDictado.parse(fila.payload),
      }
    case 'conversacion':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaConversacion.parse(fila.payload),
      }
    case 'test-mixto':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaTestMixto.parse(fila.payload),
      }
    case 'construir-oracion':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaConstruirOracion.parse(fila.payload),
      }
    case 'detectar-error':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaDetectarError.parse(fila.payload),
      }
    case 'lectura':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaLectura.parse(fila.payload),
      }
    case 'gramatica':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaGramatica.parse(fila.payload),
      }
    case 'llamada':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaLlamada.parse(fila.payload),
      }
    case 'highlighter':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaHighlighter.parse(fila.payload),
      }
    case 'true-false':
      return {
        id: fila.id,
        tipo: fila.tipo,
        orden: fila.orden,
        payload: esquemaVerdaderoFalso.parse(fila.payload),
      }
    default:
      return null
  }
}

export async function obtenerLeccionPorSlug(
  slug: string,
  incluirProfundidad = false,
): Promise<LeccionCompleta | null> {
  const baseDeDatos = obtenerBaseDeDatos()

  const filasLeccion = await baseDeDatos
    .select({
      id: lessons.id,
      titulo: lessons.titulo,
      slug: lessons.slug,
      dificultad: lessons.difficulty,
      tipo: lessons.tipo,
      intencion: lessons.intencion,
      duracionMinutos: lessons.duracionMinutos,
      nivelCefr: lessons.cefrLevel,
      topikLevel: units.topikLevel,
      unidadTitulo: units.titulo,
      cursoTitulo: courses.title,
      cursoId: units.courseId,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .innerJoin(courses, eq(units.courseId, courses.id))
    .where(and(eq(lessons.slug, slug), isNull(lessons.deletedAt)))
    .limit(1)

  const leccion = filasLeccion[0]

  if (!leccion) {
    return null
  }

  // El chat y la llamada no se ofrecen en A0 aunque queden filas viejas en la
  // base. La página convierte este nulo en un 404.
  if (esChatOLlamadaDeA0(leccion.nivelCefr, leccion.tipo)) {
    return null
  }

  const filasEjercicios = await baseDeDatos
    .select({
      id: exercises.id,
      tipo: exercises.tipo,
      orden: exercises.orden,
      payload: exercises.payload,
    })
    .from(exercises)
    .where(eq(exercises.lessonId, leccion.id))
    .orderBy(asc(exercises.orden))

  const ejercicios = filasEjercicios
    .map((fila) => construirEjercicio(fila))
    .filter((ejercicio): ejercicio is EjercicioReproducible => ejercicio !== null)

  const filasRegla = await baseDeDatos
    .select({
      nombre: grammarRules.name,
      formula: grammarRules.formula,
      ejemplos: grammarRules.examples,
      excepciones: grammarRules.exceptions,
      comparacionEs: grammarRules.comparisonEs,
      ...(incluirProfundidad
        ? {
            comparacionEn: grammarRules.comparisonEn,
            comparacionZh: grammarRules.comparisonZh,
            ejemplosAvanzados: grammarRules.advancedExamples,
            etimologia: grammarRules.etymology,
          }
        : {}),
    })
    .from(lessonGrammar)
    .innerJoin(grammarRules, eq(lessonGrammar.grammarRuleId, grammarRules.id))
    .where(eq(lessonGrammar.lessonId, leccion.id))
    .limit(1)

  const filaRegla = filasRegla[0]
  const regla = filaRegla
    ? esquemaReglaGramatical.parse({
        nombre: filaRegla.nombre,
        formula: filaRegla.formula,
        ejemplos: filaRegla.ejemplos,
        excepciones: filaRegla.excepciones,
        comparacionEs: filaRegla.comparacionEs ?? undefined,
        ...(incluirProfundidad
          ? {
              comparacionEn: filaRegla.comparacionEn ?? undefined,
              comparacionZh: filaRegla.comparacionZh ?? undefined,
              ejemplosAvanzados: filaRegla.ejemplosAvanzados ?? undefined,
              etimologia: filaRegla.etimologia ?? undefined,
            }
          : {}),
      })
    : null

  const siguiente = await obtenerSiguienteLeccion(baseDeDatos, leccion.cursoId, leccion.id)

  const tipo = TIPOS_LECCION.find((candidato) => candidato === leccion.tipo) ?? 'estandar'

  return {
    id: leccion.id,
    titulo: leccion.titulo,
    slug: leccion.slug,
    dificultad: leccion.dificultad,
    tipo,
    intencion: leccion.intencion,
    duracionMinutos: leccion.duracionMinutos,
    nivelCefr: leccion.nivelCefr,
    topikLevel: leccion.topikLevel,
    cursoTitulo: leccion.cursoTitulo,
    unidadTitulo: leccion.unidadTitulo,
    ejercicios,
    regla,
    siguiente,
  }
}

async function obtenerSiguienteLeccion(
  baseDeDatos: ReturnType<typeof obtenerBaseDeDatos>,
  cursoId: string,
  leccionId: string,
): Promise<LeccionSiguiente | null> {
  const filas = await baseDeDatos
    .select({
      id: lessons.id,
      slug: lessons.slug,
      titulo: lessons.titulo,
      tipo: lessons.tipo,
      nivelCefr: units.cefrLevel,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(and(eq(units.courseId, cursoId), isNull(lessons.deletedAt)))
    .orderBy(asc(units.orden), asc(lessons.orden))

  const indice = filas.findIndex((fila) => fila.id === leccionId)

  if (indice === -1) {
    return null
  }

  // Salta el chat y la llamada de A0 para que el botón de siguiente lección
  // nunca caiga en una lección que ya no se ofrece.
  const siguiente = filas
    .slice(indice + 1)
    .find((fila) => !esChatOLlamadaDeA0(fila.nivelCefr, fila.tipo))

  return siguiente ? { slug: siguiente.slug, titulo: siguiente.titulo } : null
}
