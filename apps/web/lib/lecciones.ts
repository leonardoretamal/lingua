import { and, asc, eq, isNull } from 'drizzle-orm'

import {
  esquemaEmparejar,
  esquemaOpcionMultiple,
  esquemaOrdenarPalabras,
  esquemaPresentacion,
  esquemaReglaGramatical,
  exercises,
  grammarRules,
  lessonGrammar,
  lessons,
  units,
} from '@lingua/db'
import type {
  NivelCEFR,
  PayloadEmparejar,
  PayloadOpcionMultiple,
  PayloadOrdenarPalabras,
  PayloadPresentacion,
  ReglaGramatical,
  TipoEjercicio,
} from '@lingua/types'

import { obtenerBaseDeDatos } from './base-de-datos'

export type EjercicioReproducible =
  | { id: string; tipo: 'presentacion'; orden: number; payload: PayloadPresentacion }
  | { id: string; tipo: 'escuchar-elegir'; orden: number; payload: PayloadOpcionMultiple }
  | { id: string; tipo: 'leer-elegir'; orden: number; payload: PayloadOpcionMultiple }
  | { id: string; tipo: 'ordenar-palabras'; orden: number; payload: PayloadOrdenarPalabras }
  | { id: string; tipo: 'emparejar'; orden: number; payload: PayloadEmparejar }

export interface LeccionCompleta {
  id: string
  titulo: string
  slug: string
  dificultad: number
  nivelCefr: NivelCEFR
  topikLevel: number
  unidadTitulo: string
  ejercicios: EjercicioReproducible[]
  regla: ReglaGramatical | null
}

interface FilaEjercicio {
  id: string
  tipo: TipoEjercicio
  orden: number
  payload: Record<string, unknown>
}

function construirEjercicio(fila: FilaEjercicio): EjercicioReproducible | null {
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
    default:
      return null
  }
}

export async function obtenerLeccionPorSlug(slug: string): Promise<LeccionCompleta | null> {
  const baseDeDatos = obtenerBaseDeDatos()

  const filasLeccion = await baseDeDatos
    .select({
      id: lessons.id,
      titulo: lessons.titulo,
      slug: lessons.slug,
      dificultad: lessons.difficulty,
      nivelCefr: lessons.cefrLevel,
      topikLevel: units.topikLevel,
      unidadTitulo: units.titulo,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(and(eq(lessons.slug, slug), isNull(lessons.deletedAt)))
    .limit(1)

  const leccion = filasLeccion[0]

  if (!leccion) {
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
      etimologia: grammarRules.etymology,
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
        etimologia: filaRegla.etimologia ?? undefined,
      })
    : null

  return {
    id: leccion.id,
    titulo: leccion.titulo,
    slug: leccion.slug,
    dificultad: leccion.dificultad,
    nivelCefr: leccion.nivelCefr,
    topikLevel: leccion.topikLevel,
    unidadTitulo: leccion.unidadTitulo,
    ejercicios,
    regla,
  }
}
