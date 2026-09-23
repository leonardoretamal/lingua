import { and, asc, eq, gte, isNull, lte, notInArray, sql } from 'drizzle-orm'
import { Temporal } from 'temporal-polyfill'

import { courses, lessons, reviewCards, units, userProgress } from '@lingua/db'

import { obtenerBaseDeDatos } from './base-de-datos'

export interface ResumenXp {
  totalXp: number
  racha: number
  metaDiariaMinutos: number
  modoGramaticaProfunda: boolean
  recordatorioHabilitado: boolean
  recordatorioHora: number
  recordatorioZona: string
  rachasCongeladas: number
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

export type EstadoLeccion = 'completada' | 'actual' | 'bloqueada'

export interface NodoLeccion {
  id: string
  slug: string
  titulo: string
  orden: number
  dificultad: number
  tipo: string
  estado: EstadoLeccion
  esPruebaNivel: boolean
  puntaje: number | null
}

export interface UnidadMapa {
  id: string
  slug: string
  titulo: string
  descripcion: string | null
  nivelCefr: string
  orden: number
  lecciones: NodoLeccion[]
  completadas: number
  total: number
  pruebaDesbloqueada: boolean
}

export interface MapaCurso {
  cursoTitulo: string
  nivelCefr: string
  unidades: UnidadMapa[]
  leccionesCompletadas: number
  leccionesTotales: number
}

export async function obtenerMapaCurso(usuarioId: string): Promise<MapaCurso | null> {
  const baseDeDatos = obtenerBaseDeDatos()

  const cursos = await baseDeDatos
    .select({
      id: courses.id,
      titulo: courses.title,
      nivelCefr: courses.targetLevel,
    })
    .from(courses)
    .where(eq(courses.isActive, true))
    .orderBy(asc(courses.targetLevel), asc(courses.createdAt))

  if (cursos.length === 0) {
    return null
  }

  const conteos = await baseDeDatos
    .select({
      courseId: units.courseId,
      total: sql<number>`count(${lessons.id})::int`,
      completadas: sql<number>`count(${userProgress.lessonId})::int`,
    })
    .from(units)
    .innerJoin(lessons, eq(lessons.unitId, units.id))
    .leftJoin(
      userProgress,
      and(
        eq(userProgress.lessonId, lessons.id),
        eq(userProgress.userId, usuarioId),
        eq(userProgress.completed, true),
      ),
    )
    .where(isNull(lessons.deletedAt))
    .groupBy(units.courseId)

  const conteoPorCurso = new Map(conteos.map((fila) => [fila.courseId, fila]))

  const incompleto = cursos.find((fila) => {
    const conteo = conteoPorCurso.get(fila.id)
    return conteo ? conteo.completadas < conteo.total : false
  })
  const conLecciones = [...cursos].reverse().find((fila) => conteoPorCurso.has(fila.id))
  const curso = incompleto ?? conLecciones ?? cursos[0]

  if (!curso) {
    return null
  }

  const filasUnidades = await baseDeDatos
    .select({
      id: units.id,
      slug: units.slug,
      titulo: units.titulo,
      descripcion: units.descripcion,
      nivelCefr: units.cefrLevel,
      orden: units.orden,
    })
    .from(units)
    .where(eq(units.courseId, curso.id))
    .orderBy(asc(units.orden))

  const filasLecciones = await baseDeDatos
    .select({
      id: lessons.id,
      unitId: lessons.unitId,
      slug: lessons.slug,
      titulo: lessons.titulo,
      orden: lessons.orden,
      dificultad: lessons.difficulty,
      tipo: lessons.tipo,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(and(eq(units.courseId, curso.id), isNull(lessons.deletedAt)))
    .orderBy(asc(units.orden), asc(lessons.orden))

  const filasProgreso = await baseDeDatos
    .select({
      lessonId: userProgress.lessonId,
      completada: userProgress.completed,
      puntaje: userProgress.score,
    })
    .from(userProgress)
    .where(and(eq(userProgress.userId, usuarioId), eq(userProgress.completed, true)))

  const progresoPorLeccion = new Map(filasProgreso.map((fila) => [fila.lessonId, fila.puntaje]))

  const leccionesPorUnidad = new Map<string, typeof filasLecciones>()

  for (const leccion of filasLecciones) {
    const acumuladas = leccionesPorUnidad.get(leccion.unitId) ?? []
    acumuladas.push(leccion)
    leccionesPorUnidad.set(leccion.unitId, acumuladas)
  }

  let leccionesCompletadas = 0
  let leccionesTotales = 0
  let indiceActualConsumido = false
  const unidadesMapa: UnidadMapa[] = []

  for (const unidad of filasUnidades) {
    const leccionesUnidad = leccionesPorUnidad.get(unidad.id) ?? []
    const normales = leccionesUnidad.filter((leccion) => leccion.tipo !== 'prueba-nivel')

    const completadasNormales = normales.filter((leccion) =>
      progresoPorLeccion.has(leccion.id),
    ).length
    const pruebaDesbloqueada = normales.length > 0 && completadasNormales === normales.length

    const nodos: NodoLeccion[] = []
    let actualAsignada = false

    for (const leccion of leccionesUnidad) {
      const puntaje = progresoPorLeccion.get(leccion.id)
      const completada = puntaje !== undefined
      const esPrueba = leccion.tipo === 'prueba-nivel'
      const desbloqueadaParaAvanzar = esPrueba ? pruebaDesbloqueada : true
      let estado: EstadoLeccion

      if (completada) {
        estado = 'completada'
      } else if (!indiceActualConsumido && !actualAsignada && desbloqueadaParaAvanzar) {
        estado = 'actual'
        actualAsignada = true
        indiceActualConsumido = true
      } else {
        estado = 'bloqueada'
      }

      if (completada) {
        leccionesCompletadas += 1
      }

      leccionesTotales += 1
      nodos.push({
        id: leccion.id,
        slug: leccion.slug,
        titulo: leccion.titulo,
        orden: leccion.orden,
        dificultad: leccion.dificultad,
        tipo: leccion.tipo,
        estado,
        esPruebaNivel: esPrueba,
        puntaje: puntaje ?? null,
      })
    }

    unidadesMapa.push({
      id: unidad.id,
      slug: unidad.slug,
      titulo: unidad.titulo,
      descripcion: unidad.descripcion,
      nivelCefr: unidad.nivelCefr,
      orden: unidad.orden,
      lecciones: nodos,
      completadas: completadasNormales,
      total: normales.length,
      pruebaDesbloqueada,
    })
  }

  return {
    cursoTitulo: curso.titulo,
    nivelCefr: curso.nivelCefr,
    unidades: unidadesMapa,
    leccionesCompletadas,
    leccionesTotales,
  }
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
    recordatorioHabilitado: fila?.reminderEnabled ?? true,
    recordatorioHora: fila?.reminderHour ?? 9,
    recordatorioZona: fila?.reminderTimezone ?? 'America/Lima',
    rachasCongeladas: fila?.streakFreezes ?? 0,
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
    .innerJoin(courses, eq(units.courseId, courses.id))
    .where(
      idsCompletadas.length > 0
        ? and(isNull(lessons.deletedAt), notInArray(lessons.id, idsCompletadas))
        : isNull(lessons.deletedAt),
    )
    .orderBy(courses.targetLevel, units.orden, lessons.orden)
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
