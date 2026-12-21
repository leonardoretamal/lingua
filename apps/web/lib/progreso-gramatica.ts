import { and, asc, count, eq, inArray, isNull } from 'drizzle-orm'

import {
  esquemaReglaGramatical,
  exercises,
  grammarRules,
  lessonGrammar,
  lessons,
  reviewCards,
  userMistakes,
  userProgress,
} from '@lingua/db'
import type { NivelCEFR, ReglaGramatical } from '@lingua/types'

import { obtenerBaseDeDatos } from './base-de-datos'
import { construirEjercicio, type EjercicioReproducible } from './lecciones'

// Una sesión de repaso por regla no debe convertirse en una lección larga:
// se limita a los ejercicios con más señales de dificultad.
const LIMITE_EJERCICIOS_REPASO_REGLA = 10

export interface ProgresoRegla {
  leccionesTotales: number
  leccionesCompletadas: number
  ejerciciosTotales: number
  ejerciciosPracticados: number
  porcentajeAcierto: number | null
}

export interface RepasoDeRegla {
  slug: string
  nombre: string
  nivelCefr: NivelCEFR
  regla: ReglaGramatical
  ejercicios: EjercicioReproducible[]
}

interface FilaEjercicioRegla {
  id: string
  reglaId: string
  tipo: string
  orden: number
  payload: Record<string, unknown>
}

interface EstadisticaEjercicio {
  aciertos: number
  intentos: number
}

export async function obtenerProgresoReglas(
  usuarioId: string,
  reglaIds: string[],
): Promise<Record<string, ProgresoRegla>> {
  if (reglaIds.length === 0) {
    return {}
  }

  const baseDeDatos = obtenerBaseDeDatos()

  const [filasLecciones, filasCompletadas, filasEjercicios] = await Promise.all([
    baseDeDatos
      .select({ reglaId: lessonGrammar.grammarRuleId, total: count() })
      .from(lessonGrammar)
      .innerJoin(lessons, eq(lessonGrammar.lessonId, lessons.id))
      .where(and(inArray(lessonGrammar.grammarRuleId, reglaIds), isNull(lessons.deletedAt)))
      .groupBy(lessonGrammar.grammarRuleId),
    baseDeDatos
      .select({ reglaId: lessonGrammar.grammarRuleId, total: count() })
      .from(lessonGrammar)
      .innerJoin(lessons, eq(lessonGrammar.lessonId, lessons.id))
      .innerJoin(
        userProgress,
        and(
          eq(userProgress.lessonId, lessonGrammar.lessonId),
          eq(userProgress.userId, usuarioId),
          eq(userProgress.completed, true),
        ),
      )
      .where(and(inArray(lessonGrammar.grammarRuleId, reglaIds), isNull(lessons.deletedAt)))
      .groupBy(lessonGrammar.grammarRuleId),
    baseDeDatos
      .select({
        id: exercises.id,
        reglaId: lessonGrammar.grammarRuleId,
        tipo: exercises.tipo,
        orden: exercises.orden,
        payload: exercises.payload,
      })
      .from(lessonGrammar)
      .innerJoin(lessons, eq(lessonGrammar.lessonId, lessons.id))
      .innerJoin(exercises, eq(exercises.lessonId, lessons.id))
      .where(and(inArray(lessonGrammar.grammarRuleId, reglaIds), isNull(lessons.deletedAt)))
      .orderBy(asc(lessons.orden), asc(exercises.orden)),
  ])

  const ejerciciosPorRegla = agruparEjerciciosCalificables(filasEjercicios)
  const idsEjercicios = filasEjercicios
    .filter((fila) => fila.tipo !== 'presentacion')
    .map((fila) => fila.id)

  const [filasTarjetas, filasErrores] = await cargarEstadisticas(usuarioId, idsEjercicios)
  const tarjetasPorEjercicio = new Map(filasTarjetas.map((fila) => [fila.exerciseId, fila]))
  const erroresPorEjercicio = new Map(filasErrores.map((fila) => [fila.exerciseId, fila]))

  const leccionesTotalesPorRegla = new Map(filasLecciones.map((fila) => [fila.reglaId, fila.total]))
  const leccionesCompletadasPorRegla = new Map(
    filasCompletadas.map((fila) => [fila.reglaId, fila.total]),
  )

  const progreso: Record<string, ProgresoRegla> = {}

  for (const reglaId of reglaIds) {
    const ejerciciosRegla = ejerciciosPorRegla.get(reglaId) ?? []
    let aciertos = 0
    let intentos = 0
    let practicados = 0

    for (const ejercicio of ejerciciosRegla) {
      const tarjeta = tarjetasPorEjercicio.get(ejercicio.id)
      const error = erroresPorEjercicio.get(ejercicio.id)

      if (error) {
        // La bandeja de errores conserva los aciertos y los intentos aunque
        // SM-2 reinicie sus repeticiones tras un fallo, así que es la fuente
        // más estable para el porcentaje de acierto.
        practicados += 1
        aciertos += error.aciertos
        intentos += error.aciertos + error.intentos
        continue
      }

      if (tarjeta) {
        // Sin errores registrados, la tarjeta confirma que el ejercicio se
        // practicó y se resolvió al menos una vez.
        practicados += 1
        aciertos += 1
        intentos += 1
      }
    }

    progreso[reglaId] = {
      leccionesTotales: leccionesTotalesPorRegla.get(reglaId) ?? 0,
      leccionesCompletadas: leccionesCompletadasPorRegla.get(reglaId) ?? 0,
      ejerciciosTotales: ejerciciosRegla.length,
      ejerciciosPracticados: practicados,
      porcentajeAcierto: intentos > 0 ? Math.round((aciertos * 100) / intentos) : null,
    }
  }

  return progreso
}

export async function obtenerRepasoDeRegla(
  usuarioId: string,
  slug: string,
  incluirProfundidad = false,
): Promise<RepasoDeRegla | null> {
  const baseDeDatos = obtenerBaseDeDatos()

  const [filaRegla] = await baseDeDatos
    .select({
      id: grammarRules.id,
      slug: grammarRules.slug,
      nivelCefr: grammarRules.cefrLevel,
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
    .from(grammarRules)
    .where(and(eq(grammarRules.slug, slug), isNull(grammarRules.deletedAt)))
    .limit(1)

  if (!filaRegla) {
    return null
  }

  const reglaParseada = esquemaReglaGramatical.safeParse({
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

  if (!reglaParseada.success) {
    return null
  }

  const filasEjercicios = await baseDeDatos
    .select({
      id: exercises.id,
      tipo: exercises.tipo,
      orden: exercises.orden,
      payload: exercises.payload,
    })
    .from(lessonGrammar)
    .innerJoin(lessons, eq(lessonGrammar.lessonId, lessons.id))
    .innerJoin(exercises, eq(exercises.lessonId, lessons.id))
    .where(and(eq(lessonGrammar.grammarRuleId, filaRegla.id), isNull(lessons.deletedAt)))
    .orderBy(asc(lessons.orden), asc(exercises.orden))

  const calificables = filasEjercicios.filter((fila) => fila.tipo !== 'presentacion')
  const [filasTarjetas, filasErrores] = await cargarEstadisticas(
    usuarioId,
    calificables.map((fila) => fila.id),
  )
  const tarjetasPorEjercicio = new Map(filasTarjetas.map((fila) => [fila.exerciseId, fila]))
  const erroresPorEjercicio = new Map(filasErrores.map((fila) => [fila.exerciseId, fila]))

  const priorizados = calificables
    .map((fila, indice) => ({
      fila,
      indice,
      prioridad: prioridadDeEjercicio(
        tarjetasPorEjercicio.get(fila.id),
        erroresPorEjercicio.get(fila.id),
      ),
    }))
    .sort((a, b) => b.prioridad - a.prioridad || a.indice - b.indice)
    .slice(0, LIMITE_EJERCICIOS_REPASO_REGLA)
    .map((item) => item.fila)

  const ejercicios = priorizados
    .map((fila) => construirEjercicio(fila))
    .filter((ejercicio): ejercicio is EjercicioReproducible => ejercicio !== null)

  return {
    slug: filaRegla.slug,
    nombre: filaRegla.nombre,
    nivelCefr: filaRegla.nivelCefr,
    regla: reglaParseada.data,
    ejercicios,
  }
}

function agruparEjerciciosCalificables(
  filas: FilaEjercicioRegla[],
): Map<string, FilaEjercicioRegla[]> {
  const porRegla = new Map<string, FilaEjercicioRegla[]>()

  for (const fila of filas) {
    if (fila.tipo === 'presentacion') {
      continue
    }

    const actuales = porRegla.get(fila.reglaId)

    if (actuales) {
      actuales.push(fila)
    } else {
      porRegla.set(fila.reglaId, [fila])
    }
  }

  return porRegla
}

async function cargarEstadisticas(
  usuarioId: string,
  idsEjercicios: string[],
): Promise<
  [
    { exerciseId: string; repetitions: number; failureCount: number }[],
    { exerciseId: string; aciertos: number; intentos: number }[],
  ]
> {
  if (idsEjercicios.length === 0) {
    return [[], []]
  }

  const baseDeDatos = obtenerBaseDeDatos()

  return Promise.all([
    baseDeDatos
      .select({
        exerciseId: reviewCards.exerciseId,
        repetitions: reviewCards.repetitions,
        failureCount: reviewCards.failureCount,
      })
      .from(reviewCards)
      .where(
        and(eq(reviewCards.userId, usuarioId), inArray(reviewCards.exerciseId, idsEjercicios)),
      ),
    baseDeDatos
      .select({
        exerciseId: userMistakes.exerciseId,
        aciertos: userMistakes.aciertos,
        intentos: userMistakes.intentos,
      })
      .from(userMistakes)
      .where(
        and(
          eq(userMistakes.userId, usuarioId),
          inArray(userMistakes.exerciseId, idsEjercicios),
          isNull(userMistakes.deletedAt),
        ),
      ),
  ])
}

function prioridadDeEjercicio(
  tarjeta: { repetitions: number; failureCount: number } | undefined,
  error: EstadisticaEjercicio | undefined,
): number {
  if (error) {
    return error.intentos * 2 - error.aciertos
  }

  if (tarjeta) {
    return tarjeta.failureCount * 2 - tarjeta.repetitions
  }

  return 0
}
