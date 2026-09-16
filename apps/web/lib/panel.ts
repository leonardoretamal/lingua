import { and, eq, gte, isNull, lte, notInArray, sql } from 'drizzle-orm'
import { Temporal } from 'temporal-polyfill'

import { lessons, reviewCards, units, userProgress } from '@lingua/db'

import { obtenerBaseDeDatos } from './base-de-datos'

export interface ResumenXp {
  totalXp: number
  racha: number
  metaDiariaMinutos: number
  modoGramaticaProfunda: boolean
}

export interface XpPorDia {
  fecha: string
  xp: number
}

export interface ProximaLeccion {
  id: string
  titulo: string
  slug: string
  dificultad: number
  unidadTitulo: string
}

export async function obtenerUsuarioXp(usuarioId: string): Promise<ResumenXp> {
  const baseDeDatos = obtenerBaseDeDatos()
  const fila = await baseDeDatos.query.userXp.findFirst({
    where: (campos, operadores) => operadores.eq(campos.userId, usuarioId),
  })

  return {
    totalXp: fila?.totalXp ?? 0,
    racha: fila?.streak ?? 0,
    metaDiariaMinutos: fila?.dailyGoalMinutes ?? 5,
    modoGramaticaProfunda: fila?.deepGrammarMode ?? false,
  }
}

export async function obtenerXpDeHoy(usuarioId: string): Promise<number> {
  const inicioDeHoy = Temporal.Now.instant().toZonedDateTimeISO('UTC').startOfDay().toInstant()
  const baseDeDatos = obtenerBaseDeDatos()

  const filas = await baseDeDatos
    .select({ total: sql<number>`coalesce(sum(${userProgress.xp}), 0)::int` })
    .from(userProgress)
    .where(
      and(
        eq(userProgress.userId, usuarioId),
        gte(userProgress.updatedAt, new Date(inicioDeHoy.epochMilliseconds)),
      ),
    )

  return filas[0]?.total ?? 0
}

export async function obtenerXpPorDia(usuarioId: string, dias: number): Promise<XpPorDia[]> {
  const inicio = Temporal.Now.instant()
    .toZonedDateTimeISO('UTC')
    .startOfDay()
    .subtract({ days: dias - 1 })
  const baseDeDatos = obtenerBaseDeDatos()

  const filas = await baseDeDatos
    .select({
      fecha: sql<string>`to_char(${userProgress.updatedAt}, 'YYYY-MM-DD')`,
      xp: sql<number>`coalesce(sum(${userProgress.xp}), 0)::int`,
    })
    .from(userProgress)
    .where(
      and(
        eq(userProgress.userId, usuarioId),
        gte(userProgress.updatedAt, new Date(inicio.toInstant().epochMilliseconds)),
      ),
    )
    .groupBy(sql`to_char(${userProgress.updatedAt}, 'YYYY-MM-DD')`)

  const mapa = new Map(filas.map((fila) => [fila.fecha, fila.xp]))
  const resultado: XpPorDia[] = []

  for (let indice = 0; indice < dias; indice += 1) {
    const dia = inicio.add({ days: indice })
    const clave = dia.toPlainDate().toString()
    resultado.push({ fecha: clave, xp: mapa.get(clave) ?? 0 })
  }

  return resultado
}

export async function obtenerProximaLeccion(usuarioId: string): Promise<ProximaLeccion | null> {
  const baseDeDatos = obtenerBaseDeDatos()

  const completadas = await baseDeDatos
    .select({ lessonId: userProgress.lessonId })
    .from(userProgress)
    .where(and(eq(userProgress.userId, usuarioId), eq(userProgress.completed, true)))

  const idsCompletadas = completadas.map((fila) => fila.lessonId)

  const filas = await baseDeDatos
    .select({
      id: lessons.id,
      titulo: lessons.titulo,
      slug: lessons.slug,
      dificultad: lessons.difficulty,
      unidadTitulo: units.titulo,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(
      idsCompletadas.length > 0
        ? and(isNull(lessons.deletedAt), notInArray(lessons.id, idsCompletadas))
        : isNull(lessons.deletedAt),
    )
    .orderBy(units.orden, lessons.orden)
    .limit(1)

  return filas[0] ?? null
}

export async function contarRepasosPendientes(usuarioId: string): Promise<number> {
  const baseDeDatos = obtenerBaseDeDatos()

  const filas = await baseDeDatos
    .select({ total: sql<number>`count(*)::int` })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, usuarioId), lte(reviewCards.nextReview, new Date())))

  return filas[0]?.total ?? 0
}
