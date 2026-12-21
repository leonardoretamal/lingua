import {
  and,
  asc,
  count,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  ne,
  notInArray,
  or,
  sql,
} from 'drizzle-orm'
import { Temporal } from 'temporal-polyfill'

import { NIVELES_CEFR } from '@lingua/config'
import {
  courses,
  grammarRules,
  lessonGrammar,
  lessons,
  practiceDays,
  protectedWeekends,
  protectionPointMovements,
  reviewCards,
  units,
  userProgress,
} from '@lingua/db'
import type { NivelCEFR } from '@lingua/types'

import { obtenerBaseDeDatos } from './base-de-datos'
import { normalizarDiasEstudio } from './dias-estudio'
import { esChatOLlamadaDeA0, nivelDesbloqueadoEnMapa } from './niveles-desbloqueo'
import {
  CONGELADAS_POR_MES,
  COSTO_FIN_DE_SEMANA,
  calcularProgresoCanje,
  clavesMisionesVigentes,
  construirMisionesConEstado,
  domingoDeSabado,
  etiquetaRangoFinDeSemana,
  fechaLocal,
  mesLocal,
  proximoSabadoCanje,
  zonaHorariaSegura,
} from './proteccion-racha'
import type { ResumenProteccionRacha } from './proteccion-racha-esquemas'

export interface ResumenXp {
  totalXp: number
  racha: number
  metaDiariaMinutos: number
  diasEstudio: number[]
  minutosSesion: number
  modoGramaticaProfunda: boolean
  recordatorioHabilitado: boolean
  recordatorioHora: number
  recordatorioZona: string
  rachasCongeladas: number
  protectionPoints: number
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
  duracionMinutos: number
  unidadTitulo: string
}

export interface SugerenciaSesion {
  tocaHoy: boolean
  diaSemana: number
  etiquetaDia: string
  diasHasta: number
  minutosSesion: number
  leccionesPorSesion: number
  leccion: ProximaLeccion | null
}

export type EstadoLeccion = 'completada' | 'actual' | 'bloqueada'

export type EstadoNivel = 'completado' | 'actual' | 'disponible' | 'bloqueado'

export interface ReglaNodo {
  slug: string
  nombre: string
  formula: string
  leccionSlug: string | null
}

export interface NodoLeccion {
  id: string
  slug: string
  titulo: string
  orden: number
  dificultad: number
  tipo: string
  intencion: string
  duracionMinutos: number
  estado: EstadoLeccion
  esPruebaNivel: boolean
  esPruebaUnidad: boolean
  esGramatica: boolean
  esChat: boolean
  esLlamada: boolean
  puntaje: number | null
  regla: ReglaNodo | null
}

export interface UnidadMapa {
  id: string
  slug: string
  titulo: string
  descripcion: string | null
  nivelCefr: NivelCEFR
  orden: number
  lecciones: NodoLeccion[]
  completadas: number
  total: number
}

export interface NivelMapa {
  id: string | null
  slug: string | null
  titulo: string
  nivelCefr: NivelCEFR
  unidades: UnidadMapa[]
  leccionesCompletadas: number
  leccionesTotales: number
  estado: EstadoNivel
  esFuturo: boolean
}

export interface MapaNiveles {
  niveles: NivelMapa[]
  nivelActual: NivelMapa | null
}

export interface MapaCurso {
  cursoTitulo: string
  nivelCefr: NivelCEFR
  unidades: UnidadMapa[]
  leccionesCompletadas: number
  leccionesTotales: number
}

const ETIQUETAS_NIVEL: Record<NivelCEFR, string> = {
  A0: 'Introducción',
  A1: 'Principiante inicial',
  A2: 'Principiante',
  B1: 'Intermedio inicial',
  B2: 'Intermedio',
  C1: 'Avanzado',
  C2: 'Dominio',
}

interface FilaLeccionMapa {
  id: string
  unitId: string
  slug: string
  titulo: string
  orden: number
  dificultad: number
  tipo: string
  intencion: string
  duracionMinutos: number
}

interface FilaUnidadMapa {
  id: string
  courseId: string
  slug: string
  titulo: string
  descripcion: string | null
  nivelCefr: NivelCEFR
  orden: number
}

interface NivelCrudo {
  nivelCefr: NivelCEFR
  esFuturo: boolean
  curso: { id: string; slug: string; titulo: string } | null
  unidades: FilaUnidadMapa[]
  lecciones: FilaLeccionMapa[]
  normalCompleto: boolean
  todoCompleto: boolean
  iniciado: boolean
  estado: EstadoNivel
}

export async function obtenerMapaNiveles(usuarioId: string): Promise<MapaNiveles> {
  const baseDeDatos = obtenerBaseDeDatos()

  const [filasCursos, filasUnidades, filasLeccionesCrudas, filasProgreso, filasReglas] =
    await Promise.all([
      baseDeDatos
        .select({
          id: courses.id,
          slug: courses.slug,
          titulo: courses.title,
          nivelCefr: courses.targetLevel,
        })
        .from(courses)
        .where(eq(courses.isActive, true)),
      baseDeDatos
        .select({
          id: units.id,
          courseId: units.courseId,
          slug: units.slug,
          titulo: units.titulo,
          descripcion: units.descripcion,
          nivelCefr: units.cefrLevel,
          orden: units.orden,
        })
        .from(units)
        .orderBy(asc(units.orden)),
      baseDeDatos
        .select({
          id: lessons.id,
          unitId: lessons.unitId,
          slug: lessons.slug,
          titulo: lessons.titulo,
          orden: lessons.orden,
          dificultad: lessons.difficulty,
          tipo: lessons.tipo,
          intencion: lessons.intencion,
          duracionMinutos: lessons.duracionMinutos,
        })
        .from(lessons)
        .where(isNull(lessons.deletedAt))
        .orderBy(asc(lessons.orden)),
      baseDeDatos
        .select({ lessonId: userProgress.lessonId, puntaje: userProgress.score })
        .from(userProgress)
        .where(and(eq(userProgress.userId, usuarioId), eq(userProgress.completed, true))),
      baseDeDatos
        .select({
          lessonId: lessonGrammar.lessonId,
          reglaId: lessonGrammar.grammarRuleId,
          slug: grammarRules.slug,
          nombre: grammarRules.name,
          formula: grammarRules.formula,
        })
        .from(lessonGrammar)
        .innerJoin(grammarRules, eq(lessonGrammar.grammarRuleId, grammarRules.id)),
    ])

  const progresoPorLeccion = new Map(filasProgreso.map((fila) => [fila.lessonId, fila.puntaje]))
  const nivelPorUnidad = new Map(filasUnidades.map((unidad) => [unidad.id, unidad.nivelCefr]))
  // El chat y la llamada no se ofrecen en A0 aunque queden filas viejas en la
  // base. Al filtrar aquí, los nodos, los conteos y el desbloqueo quedan
  // consistentes en todo el mapa.
  const filasLecciones = filasLeccionesCrudas.filter(
    (fila) => !esChatOLlamadaDeA0(nivelPorUnidad.get(fila.unitId) ?? 'A1', fila.tipo),
  )
  const slugPorLeccion = new Map(filasLecciones.map((fila) => [fila.id, fila.slug]))
  const leccionesGramatica = new Set(
    filasLecciones.filter((fila) => fila.tipo === 'gramatica').map((fila) => fila.id),
  )
  const slugGramaticaPorRegla = new Map<string, string>()

  for (const fila of filasReglas) {
    if (leccionesGramatica.has(fila.lessonId)) {
      const slugLeccion = slugPorLeccion.get(fila.lessonId)

      if (slugLeccion) {
        slugGramaticaPorRegla.set(fila.reglaId, slugLeccion)
      }
    }
  }

  const reglaPorLeccion = new Map<string, ReglaNodo>(
    filasReglas.map((fila) => [
      fila.lessonId,
      {
        slug: fila.slug,
        nombre: fila.nombre,
        formula: fila.formula,
        leccionSlug: slugGramaticaPorRegla.get(fila.reglaId) ?? null,
      },
    ]),
  )

  const leccionesPorUnidad = new Map<string, FilaLeccionMapa[]>()
  for (const leccion of filasLecciones) {
    const acumuladas = leccionesPorUnidad.get(leccion.unitId) ?? []
    acumuladas.push(leccion)
    leccionesPorUnidad.set(leccion.unitId, acumuladas)
  }

  const unidadesPorCurso = new Map<string, FilaUnidadMapa[]>()
  for (const unidad of filasUnidades) {
    const acumuladas = unidadesPorCurso.get(unidad.courseId) ?? []
    acumuladas.push(unidad)
    unidadesPorCurso.set(unidad.courseId, acumuladas)
  }

  const cursosPorNivel = new Map<NivelCEFR, (typeof filasCursos)[number]>()
  for (const curso of filasCursos) {
    cursosPorNivel.set(curso.nivelCefr, curso)
  }

  const crudos: NivelCrudo[] = NIVELES_CEFR.map((nivelCefr) => {
    const curso = cursosPorNivel.get(nivelCefr)

    if (!curso) {
      return {
        nivelCefr,
        esFuturo: true,
        curso: null,
        unidades: [],
        lecciones: [],
        normalCompleto: false,
        todoCompleto: false,
        iniciado: false,
        estado: 'bloqueado' as EstadoNivel,
      }
    }

    const unidadesCurso = unidadesPorCurso.get(curso.id) ?? []
    const leccionesCurso = unidadesCurso.flatMap(
      (unidad) => leccionesPorUnidad.get(unidad.id) ?? [],
    )
    const normales = leccionesCurso.filter((leccion) => leccion.tipo !== 'prueba-nivel')
    const completadasNormales = normales.filter((leccion) =>
      progresoPorLeccion.has(leccion.id),
    ).length
    const completadasTotales = leccionesCurso.filter((leccion) =>
      progresoPorLeccion.has(leccion.id),
    ).length
    const normalCompleto = normales.length === 0 || completadasNormales === normales.length
    const todoCompleto = leccionesCurso.length > 0 && completadasTotales === leccionesCurso.length

    return {
      nivelCefr,
      esFuturo: false,
      curso: { id: curso.id, slug: curso.slug, titulo: curso.titulo },
      unidades: unidadesCurso,
      lecciones: leccionesCurso,
      normalCompleto,
      todoCompleto,
      iniciado: completadasTotales > 0,
      estado: 'bloqueado' as EstadoNivel,
    }
  })

  let anteriorCompleto = true
  let nivelActualCefr: NivelCEFR | null = null

  for (const crudo of crudos) {
    if (crudo.esFuturo) {
      crudo.estado = 'bloqueado'
      continue
    }

    const desbloqueado = anteriorCompleto || crudo.iniciado

    if (crudo.todoCompleto) {
      crudo.estado = 'completado'
    } else if (!desbloqueado) {
      crudo.estado = 'bloqueado'
    } else if (!nivelActualCefr) {
      crudo.estado = 'actual'
      nivelActualCefr = crudo.nivelCefr
    } else {
      crudo.estado = 'disponible'
    }

    anteriorCompleto = anteriorCompleto && crudo.todoCompleto
  }

  const niveles: NivelMapa[] = crudos.map((crudo) => {
    const hayAcceso = crudo.estado !== 'bloqueado'

    const unidadesOrdenadas = [...crudo.unidades].sort((a, b) => {
      const pruebaA = (leccionesPorUnidad.get(a.id) ?? []).some(
        (leccion) => leccion.tipo === 'prueba-nivel',
      )
      const pruebaB = (leccionesPorUnidad.get(b.id) ?? []).some(
        (leccion) => leccion.tipo === 'prueba-nivel',
      )

      if (pruebaA !== pruebaB) {
        return pruebaA ? 1 : -1
      }

      return a.orden - b.orden
    })

    let actualAsignado = false
    let completadasNivel = 0
    let totalNivel = 0
    const unidades: UnidadMapa[] = []

    for (const unidad of unidadesOrdenadas) {
      const leccionesUnidad = (leccionesPorUnidad.get(unidad.id) ?? []).sort(
        (a, b) => a.orden - b.orden,
      )
      const completadasUnidad = leccionesUnidad.filter((leccion) =>
        progresoPorLeccion.has(leccion.id),
      ).length

      const nodos: NodoLeccion[] = []

      for (const leccion of leccionesUnidad) {
        const puntaje = progresoPorLeccion.get(leccion.id)
        const completada = puntaje !== undefined
        const esPrueba = leccion.tipo === 'prueba-nivel'
        let estado: EstadoLeccion

        if (completada) {
          estado = 'completada'
        } else if (hayAcceso && !actualAsignado && (!esPrueba || crudo.normalCompleto)) {
          estado = 'actual'
          actualAsignado = true
        } else {
          estado = 'bloqueada'
        }

        if (completada) {
          completadasNivel += 1
        }

        totalNivel += 1
        nodos.push({
          id: leccion.id,
          slug: leccion.slug,
          titulo: leccion.titulo,
          orden: leccion.orden,
          dificultad: leccion.dificultad,
          tipo: leccion.tipo,
          intencion: leccion.intencion,
          duracionMinutos: leccion.duracionMinutos,
          estado,
          esPruebaNivel: esPrueba,
          esPruebaUnidad: leccion.tipo === 'prueba-unidad',
          esGramatica: leccion.tipo === 'gramatica',
          esChat: leccion.tipo === 'chat',
          esLlamada: leccion.tipo === 'llamada',
          puntaje: puntaje ?? null,
          regla: reglaPorLeccion.get(leccion.id) ?? null,
        })
      }

      unidades.push({
        id: unidad.id,
        slug: unidad.slug,
        titulo: unidad.titulo,
        descripcion: unidad.descripcion,
        nivelCefr: unidad.nivelCefr,
        orden: unidad.orden,
        lecciones: nodos,
        completadas: completadasUnidad,
        total: leccionesUnidad.length,
      })
    }

    const esFuturo = crudo.esFuturo
    const curso = crudo.curso

    return {
      id: curso?.id ?? null,
      slug: curso?.slug ?? null,
      titulo: curso?.titulo ?? `Coreano ${crudo.nivelCefr} · ${ETIQUETAS_NIVEL[crudo.nivelCefr]}`,
      nivelCefr: crudo.nivelCefr,
      unidades,
      leccionesCompletadas: completadasNivel,
      leccionesTotales: totalNivel,
      estado: crudo.estado,
      esFuturo,
    }
  })

  return {
    niveles,
    nivelActual: niveles.find((nivel) => nivel.estado === 'actual') ?? null,
  }
}

export async function obtenerMapaCurso(usuarioId: string): Promise<MapaCurso | null> {
  const { nivelActual } = await obtenerMapaNiveles(usuarioId)

  if (!nivelActual) {
    return null
  }

  return {
    cursoTitulo: nivelActual.titulo,
    nivelCefr: nivelActual.nivelCefr,
    unidades: nivelActual.unidades,
    leccionesCompletadas: nivelActual.leccionesCompletadas,
    leccionesTotales: nivelActual.leccionesTotales,
  }
}

interface ProgresoNivel {
  tieneCurso: boolean
  total: number
  completadas: number
}

// Condición SQL espejo de `esChatOLlamadaDeA0`: excluye el chat y la llamada
// del nivel A0 en los conteos por nivel y en la próxima lección, para que las
// filas viejas que queden en la base no inflen totales ni bloqueen el avance.
// Se escribe como disyunción para que el tipo encaje en el `and()` exterior.
function excluirConversacionA0() {
  return or(ne(courses.targetLevel, 'A0'), notInArray(lessons.tipo, ['chat', 'llamada']))
}

// Consulta ligera (tres lecturas agregadas) para conocer el nivel alcanzado y
// el bloqueo por nivel sin reconstruir el mapa completo (`obtenerMapaNiveles`).
// Las tres consultas filtran cursos activos: con un curso inactivo en un nivel
// que tambien tiene uno activo, el total de lecciones se inflaba y el nivel
// quedaba bloqueado de forma permanente.
async function obtenerProgresoPorNivel(usuarioId: string): Promise<Map<NivelCEFR, ProgresoNivel>> {
  const baseDeDatos = obtenerBaseDeDatos()

  const [filasCursos, filasTotales, filasCompletadas] = await Promise.all([
    baseDeDatos
      .select({ nivel: courses.targetLevel })
      .from(courses)
      .where(eq(courses.isActive, true)),
    baseDeDatos
      .select({ nivel: courses.targetLevel, total: count() })
      .from(lessons)
      .innerJoin(units, eq(lessons.unitId, units.id))
      .innerJoin(courses, eq(units.courseId, courses.id))
      .where(and(isNull(lessons.deletedAt), eq(courses.isActive, true), excluirConversacionA0()))
      .groupBy(courses.targetLevel),
    baseDeDatos
      .select({ nivel: courses.targetLevel, total: count() })
      .from(userProgress)
      .innerJoin(lessons, eq(userProgress.lessonId, lessons.id))
      .innerJoin(units, eq(lessons.unitId, units.id))
      .innerJoin(courses, eq(units.courseId, courses.id))
      .where(
        and(
          eq(userProgress.userId, usuarioId),
          eq(userProgress.completed, true),
          isNull(lessons.deletedAt),
          eq(courses.isActive, true),
          excluirConversacionA0(),
        ),
      )
      .groupBy(courses.targetLevel),
  ])

  const porNivel = new Map<NivelCEFR, ProgresoNivel>()

  for (const fila of filasCursos) {
    porNivel.set(fila.nivel, { tieneCurso: true, total: 0, completadas: 0 })
  }

  for (const fila of filasTotales) {
    const datos = porNivel.get(fila.nivel) ?? { tieneCurso: false, total: 0, completadas: 0 }
    datos.total = fila.total
    porNivel.set(fila.nivel, datos)
  }

  for (const fila of filasCompletadas) {
    const datos = porNivel.get(fila.nivel) ?? { tieneCurso: false, total: 0, completadas: 0 }
    datos.completadas = fila.total
    porNivel.set(fila.nivel, datos)
  }

  return porNivel
}

export async function obtenerNivelAlcanzado(usuarioId: string): Promise<NivelCEFR> {
  const porNivel = await obtenerProgresoPorNivel(usuarioId)
  let ultimoCompletado: NivelCEFR | null = null

  for (const nivel of NIVELES_CEFR) {
    const datos = porNivel.get(nivel)

    if (!datos?.tieneCurso) {
      continue
    }

    const completo = datos.total > 0 && datos.completadas === datos.total

    if (!completo) {
      return nivel
    }

    ultimoCompletado = nivel
  }

  return ultimoCompletado ?? 'A0'
}

// Un nivel esta desbloqueado si el anterior esta completo o si la persona ya
// empezo el nivel. Misma regla que usa el mapa del panel.
export async function nivelDesbloqueado(usuarioId: string, nivel: NivelCEFR): Promise<boolean> {
  const porNivel = await obtenerProgresoPorNivel(usuarioId)

  return nivelDesbloqueadoEnMapa(porNivel, NIVELES_CEFR, nivel)
}

export async function obtenerUsuarioXp(usuarioId: string): Promise<ResumenXp> {
  const baseDeDatos = obtenerBaseDeDatos()
  const fila = await baseDeDatos.query.userXp.findFirst({
    where: (campos, operadores) => operadores.eq(campos.userId, usuarioId),
  })
  const zona = zonaHorariaSegura(fila?.reminderTimezone)
  const mesActual = mesLocal(fechaLocal(Temporal.Now.instant(), zona))

  return {
    totalXp: fila?.totalXp ?? 0,
    racha: fila?.streak ?? 0,
    metaDiariaMinutos: fila?.dailyGoalMinutes ?? 5,
    diasEstudio: normalizarDiasEstudio(fila?.diasEstudio),
    minutosSesion: [5, 10, 15, 20].includes(fila?.minutosSesion ?? 10)
      ? (fila?.minutosSesion ?? 10)
      : 10,
    modoGramaticaProfunda: fila?.deepGrammarMode ?? false,
    recordatorioHabilitado: fila?.reminderEnabled ?? true,
    recordatorioHora: fila?.reminderHour ?? 9,
    recordatorioZona: zona,
    rachasCongeladas:
      fila?.streakFreezeMonth === mesActual ? fila.streakFreezes : CONGELADAS_POR_MES,
    protectionPoints: fila?.protectionPoints ?? 0,
  }
}

export async function obtenerResumenProteccionRacha(
  usuarioId: string,
): Promise<ResumenProteccionRacha> {
  const baseDeDatos = obtenerBaseDeDatos()
  const fila = await baseDeDatos.query.userXp.findFirst({
    where: (campos, operadores) => operadores.eq(campos.userId, usuarioId),
  })
  const zona = zonaHorariaSegura(fila?.reminderTimezone)
  const hoy = fechaLocal(Temporal.Now.instant(), zona)
  const mesActual = mesLocal(hoy)
  const sabado = proximoSabadoCanje(hoy)
  const domingo = domingoDeSabado(sabado)
  const clavesVigentes = clavesMisionesVigentes(hoy)
  const [finesProtegidos, movimientos] = await Promise.all([
    baseDeDatos
      .select({ id: protectedWeekends.id })
      .from(protectedWeekends)
      .where(
        and(
          eq(protectedWeekends.userId, usuarioId),
          eq(protectedWeekends.sabado, sabado.toString()),
        ),
      )
      .limit(1),
    baseDeDatos
      .select({ clave: protectionPointMovements.clave })
      .from(protectionPointMovements)
      .where(
        and(
          eq(protectionPointMovements.userId, usuarioId),
          inArray(protectionPointMovements.clave, clavesVigentes),
        ),
      ),
  ])

  const clavesCompletadas = new Set(movimientos.map((movimiento) => movimiento.clave))
  const { misiones, proximaMision } = construirMisionesConEstado(clavesCompletadas, hoy)
  const puntos = fila?.protectionPoints ?? 0
  const progreso = calcularProgresoCanje(puntos)

  return {
    racha: fila?.streak ?? 0,
    puntos,
    costoFinDeSemana: COSTO_FIN_DE_SEMANA,
    faltanPuntos: progreso.faltan,
    puedeCanjear: progreso.alcanza,
    porcentajeAlCosto: progreso.porcentaje,
    congeladasAutomaticas:
      fila?.streakFreezeMonth === mesActual ? fila.streakFreezes : CONGELADAS_POR_MES,
    congeladasPorMes: CONGELADAS_POR_MES,
    zonaHoraria: zona,
    misiones,
    proximaMision,
    proximoFinDeSemana: {
      sabado: sabado.toString(),
      domingo: domingo.toString(),
      protegido: finesProtegidos.length > 0,
      etiqueta: etiquetaRangoFinDeSemana(sabado),
    },
  }
}

export async function obtenerXpDeHoy(usuarioId: string): Promise<number> {
  const baseDeDatos = obtenerBaseDeDatos()
  const fila = await baseDeDatos.query.userXp.findFirst({
    where: (campos, operadores) => operadores.eq(campos.userId, usuarioId),
  })
  const zona = zonaHorariaSegura(fila?.reminderTimezone)
  const hoy = fechaLocal(Temporal.Now.instant(), zona)

  const [dia] = await baseDeDatos
    .select({ xpGanado: practiceDays.xpGanado })
    .from(practiceDays)
    .where(and(eq(practiceDays.userId, usuarioId), eq(practiceDays.fecha, hoy.toString())))
    .limit(1)

  return dia?.xpGanado ?? 0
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
      duracionMinutos: lessons.duracionMinutos,
      unidadTitulo: units.titulo,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .innerJoin(courses, eq(units.courseId, courses.id))
    .where(
      idsCompletadas.length > 0
        ? and(
            isNull(lessons.deletedAt),
            notInArray(lessons.id, idsCompletadas),
            excluirConversacionA0(),
          )
        : and(isNull(lessons.deletedAt), excluirConversacionA0()),
    )
    .orderBy(courses.targetLevel, units.orden, lessons.orden)
    .limit(1)

  return filas[0] ?? null
}

const NOMBRES_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

// Sugiere la proxima sesion segun el plan semanal. Si hoy no es dia de
// estudio, devuelve el proximo dia elegido. La meta diaria no se toca: solo
// cambia la recomendacion de cuando y cuanto practicar.
export async function obtenerSugerenciaSesion(usuarioId: string): Promise<SugerenciaSesion> {
  const [resumen, leccion] = await Promise.all([
    obtenerUsuarioXp(usuarioId),
    obtenerProximaLeccion(usuarioId),
  ])
  const dias = resumen.diasEstudio
  let diaDeHoy: number

  try {
    diaDeHoy = Temporal.Now.instant().toZonedDateTimeISO(resumen.recordatorioZona).dayOfWeek
  } catch {
    // Una zona guardada invalida no debe romper el panel.
    diaDeHoy = Temporal.Now.instant().toZonedDateTimeISO('UTC').dayOfWeek
  }

  let diaSemana = diaDeHoy
  let diasHasta = 0

  if (!dias.includes(diaDeHoy)) {
    for (let delta = 1; delta <= 7; delta += 1) {
      const candidato = ((diaDeHoy - 1 + delta) % 7) + 1

      if (dias.includes(candidato)) {
        diaSemana = candidato
        diasHasta = delta
        break
      }
    }
  }

  const duracionLeccion = Math.max(leccion?.duracionMinutos ?? 5, 1)

  return {
    tocaHoy: diasHasta === 0,
    diaSemana,
    etiquetaDia: NOMBRES_DIA[diaSemana - 1] ?? 'lunes',
    diasHasta,
    minutosSesion: resumen.minutosSesion,
    leccionesPorSesion: Math.max(1, Math.floor(resumen.minutosSesion / duracionLeccion)),
    leccion,
  }
}

export async function contarRepasosPendientes(usuarioId: string): Promise<number> {
  const baseDeDatos = obtenerBaseDeDatos()

  const filas = await baseDeDatos
    .select({ total: sql<number>`count(*)::int` })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, usuarioId), lte(reviewCards.nextReview, new Date())))

  return filas[0]?.total ?? 0
}
