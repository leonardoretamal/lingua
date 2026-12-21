import type { NivelCEFR } from '@lingua/types'
import { UMBRAL_APROBACION_LECCION, calcularNivel, calcularXpEjercicio } from '@lingua/config'
import {
  achievements,
  esquemaRequisitoLogro,
  exercises,
  lessons,
  reviewCards,
  units,
  userAchievements,
  userMistakes,
  userProgress,
  userXp,
  vocabularyStrength,
  type BaseDeDatos,
} from '@lingua/db'
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  lte,
  ne,
  notInArray,
  sql,
} from 'drizzle-orm'
import { Temporal } from 'temporal-polyfill'

import { obtenerBaseDeDatos } from './base-de-datos'
import { UMBRAL_APROBACION_CHAT } from './chat-leccion'
import { corregirEjercicio, corregirVoz, esEjercicioLocal, esEjercicioVoz } from './correctores'
import { normalizarDiasEstudio, serializarDiasEstudio } from './dias-estudio'
import { construirEjercicio, type EjercicioReproducible, type FilaEjercicio } from './lecciones'
import { UMBRAL_APROBACION_LLAMADA } from './llamada-leccion'
import { nivelDesbloqueado } from './panel'
import type {
  LogroDesbloqueado,
  ResultadoEjercicioProgreso,
  ResumenProgreso,
} from './progreso-esquemas'
import {
  ejerciciosCalificables,
  ordenarParaCandado,
  predecesorasPendientes,
  permiteOmitidosEnLeccion,
  pruebaNivelAprobada,
  puedeCerrarPorModoLeccion,
  validarConjuntoConOmitidos,
} from './progreso-integridad'
import { mejorPuntaje } from './progreso-puntaje'
import { calidadDesdePuntaje, calcularSm2, type EstadoSm2 } from './repaso'
import { fuerzaDesde, palabrasDeEjercicio } from './vocabulario'

type Transaccion = Parameters<Parameters<BaseDeDatos['transaction']>[0]>[0]

export type RegistroLeccion =
  | { estado: 'ok'; resumen: ResumenProgreso }
  | { estado: 'no-existe' }
  | { estado: 'bloqueada' }
  | { estado: 'datos-invalidos' }

// Recalcula en el servidor el puntaje de los ejercicios locales y de voz con
// los mismos correctores que usa el navegador. Los ejercicios de IA conservan
// lo que informa el cliente porque no se pueden recomputar aqui. Sin valor
// valido el puntaje es 0 y nunca se confia en el numero del cliente.
function calcularPuntajesPorEjercicio(
  filas: FilaEjercicio[],
  resultados: ResultadoEjercicioProgreso[],
): Map<string, number> {
  const porId = new Map(filas.map((fila) => [fila.id, fila]))
  const puntajePorId = new Map<string, number>()

  for (const resultado of resultados) {
    if ('omitido' in resultado) {
      continue
    }

    const fila = porId.get(resultado.ejercicioId)

    if (!fila) {
      continue
    }

    const ejercicio = construirEjercicio(fila)

    if (!ejercicio) {
      continue
    }

    if (esEjercicioLocal(ejercicio)) {
      const puntaje =
        'valor' in resultado ? corregirEjercicio(ejercicio, resultado.valor).puntaje : 0
      puntajePorId.set(resultado.ejercicioId, puntaje)
      continue
    }

    // La voz se recomputa desde la transcripcion enviada, igual que los
    // locales: sin valor de voz valido el puntaje es 0 y el numero del
    // cliente se ignora.
    if (esEjercicioVoz(ejercicio)) {
      const puntaje =
        'valor' in resultado && resultado.valor.tipo === 'voz'
          ? corregirVoz(ejercicio, resultado.valor).puntaje
          : 0
      puntajePorId.set(resultado.ejercicioId, puntaje)
      continue
    }

    puntajePorId.set(resultado.ejercicioId, 'puntaje' in resultado ? resultado.puntaje : 0)
  }

  return puntajePorId
}

async function actualizarFuerzaVocabulario(
  tx: Transaccion,
  usuarioId: string,
  filas: (FilaEjercicio & { lessonId?: string })[],
  puntajePorId: Map<string, number>,
  lessonIdRespaldo: string,
): Promise<void> {
  const entradas = new Map<string, { lessonId: string; exerciseId: string; acierto: boolean }>()

  for (const fila of filas) {
    const puntaje = puntajePorId.get(fila.id)

    if (puntaje === undefined) {
      continue
    }

    const ejercicio = construirEjercicio(fila)

    if (!ejercicio) {
      continue
    }

    for (const palabra of palabrasDeEjercicio(ejercicio)) {
      if (!entradas.has(palabra)) {
        entradas.set(palabra, {
          lessonId: fila.lessonId ?? lessonIdRespaldo,
          exerciseId: fila.id,
          acierto: puntaje >= UMBRAL_APROBACION_LECCION,
        })
      }
    }
  }

  if (entradas.size === 0) {
    return
  }

  const existentes = await tx
    .select()
    .from(vocabularyStrength)
    .where(
      and(
        eq(vocabularyStrength.userId, usuarioId),
        inArray(vocabularyStrength.word, [...entradas.keys()]),
      ),
    )

  const porPalabra = new Map(existentes.map((fila) => [fila.word, fila]))
  const ahora = new Date()

  const valores = [...entradas.entries()].map(([word, entrada]) => {
    const previo = porPalabra.get(word)
    const aciertos = (previo?.aciertos ?? 0) + (entrada.acierto ? 1 : 0)
    const fallos = (previo?.fallos ?? 0) + (entrada.acierto ? 0 : 1)

    return {
      userId: usuarioId,
      word,
      lessonId: entrada.lessonId,
      exerciseId: entrada.exerciseId,
      strength: fuerzaDesde(aciertos, fallos),
      aciertos,
      fallos,
      lastPracticedAt: ahora,
    }
  })

  await tx
    .insert(vocabularyStrength)
    .values(valores)
    .onConflictDoUpdate({
      target: [vocabularyStrength.userId, vocabularyStrength.word],
      set: {
        lessonId: sql`excluded.lesson_id`,
        exerciseId: sql`excluded.exercise_id`,
        strength: sql`excluded.strength`,
        aciertos: sql`excluded.aciertos`,
        fallos: sql`excluded.fallos`,
        lastPracticedAt: sql`excluded.last_practiced_at`,
        updatedAt: ahora,
      },
    })
}

// Candado intra-nivel: la leccion solo se puede registrar si todas sus
// predecesoras en el orden del nivel estan completadas. Repetir una leccion
// ya completada siempre se permite. Falla cerrada ante lecciones ajenas.
async function intraNivelDesbloqueada(
  usuarioId: string,
  leccion: { id: string; courseId: string },
): Promise<boolean> {
  const baseDeDatos = obtenerBaseDeDatos()

  const filas = await baseDeDatos
    .select({
      id: lessons.id,
      orden: lessons.orden,
      tipo: lessons.tipo,
      unidadOrden: units.orden,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(and(eq(units.courseId, leccion.courseId), isNull(lessons.deletedAt)))

  const ordenadas = ordenarParaCandado(
    filas.map((fila) => ({
      id: fila.id,
      unidadOrden: fila.unidadOrden,
      leccionOrden: fila.orden,
      esPrueba: fila.tipo === 'prueba-nivel',
    })),
  )

  const filasProgreso = await baseDeDatos
    .select({ lessonId: userProgress.lessonId })
    .from(userProgress)
    .where(and(eq(userProgress.userId, usuarioId), eq(userProgress.completed, true)))

  const completadas = new Set(filasProgreso.map((fila) => fila.lessonId))

  if (completadas.has(leccion.id)) {
    return true
  }

  return predecesorasPendientes(ordenadas, completadas, leccion.id).length === 0
}

export interface LogroEstadistica {
  slug: string
  nombre: string
  descripcion: string | null
  desbloqueado: boolean
  desbloqueadoEn: Date | null
}

export interface EstadisticasUsuario {
  totalXp: number
  nivel: number
  racha: number
  leccionesCompletadas: number
  precisionPromedio: number
  repasosPendientes: number
  logros: LogroEstadistica[]
}

export interface RepasoPendiente {
  ejercicios: EjercicioReproducible[]
  nivelCefr: NivelCEFR
}

// Sesion en la que se origino el error: la leccion, el repaso o la prueba de
// nivel.
export type OrigenError = 'leccion' | 'repaso' | 'prueba'

export const CONGELADAS_POR_MES = 2

function fechaUtcActual(): Temporal.PlainDate {
  return Temporal.Now.instant().toZonedDateTimeISO('UTC').toPlainDate()
}

function mesUtcActual(fecha: Temporal.PlainDate): string {
  return `${fecha.year}-${String(fecha.month).padStart(2, '0')}`
}

interface ResumenXpRacha {
  xpTotal: number
  nivel: number
  racha: number
  congeladaUsada: boolean
}

async function actualizarXpYRacha(
  tx: Transaccion,
  usuarioId: string,
  xpOtorgado: number,
): Promise<ResumenXpRacha> {
  const hoy = fechaUtcActual()
  const mesActual = mesUtcActual(hoy)
  const fila = await tx.query.userXp.findFirst({
    where: (campos, operadores) => operadores.eq(campos.userId, usuarioId),
  })

  let racha = 1
  let congeladas = CONGELADAS_POR_MES
  let congeladaUsada = false

  if (fila) {
    congeladas = fila.streakFreezeMonth === mesActual ? fila.streakFreezes : CONGELADAS_POR_MES

    if (fila.lastPracticeDate) {
      const ultimaPractica = Temporal.PlainDate.from(fila.lastPracticeDate)
      const diferencia = ultimaPractica.until(hoy).days

      if (diferencia === 0) {
        racha = fila.streak
      } else if (diferencia === 1) {
        racha = fila.streak + 1
      } else {
        const necesarias = diferencia - 1

        if (congeladas >= necesarias) {
          congeladas -= necesarias
          racha = fila.streak
          congeladaUsada = true
        }
      }
    }
  }

  const totalXp = (fila?.totalXp ?? 0) + xpOtorgado
  const nivel = calcularNivel(totalXp).nivel
  const valores = {
    totalXp,
    level: nivel,
    streak: racha,
    lastPracticeDate: hoy.toString(),
    streakFreezes: congeladas,
    streakFreezeMonth: mesActual,
  }

  if (fila) {
    await tx.update(userXp).set(valores).where(eq(userXp.id, fila.id))
  } else {
    await tx.insert(userXp).values({ userId: usuarioId, ...valores })
  }

  return { xpTotal: totalXp, nivel, racha, congeladaUsada }
}

async function actualizarTarjetasRepaso(
  tx: Transaccion,
  usuarioId: string,
  ejercicios: { id: string; difficulty: number }[],
  puntajePorId: Map<string, number>,
  omitidos: { id: string }[] = [],
): Promise<number> {
  const idsOmitidos = new Set(omitidos.map((ejercicio) => ejercicio.id))
  const ids = [...new Set([...ejercicios.map((ejercicio) => ejercicio.id), ...idsOmitidos])]

  if (ids.length === 0) {
    return 0
  }

  const ahora = new Date()
  const existentes = await tx
    .select()
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, usuarioId), inArray(reviewCards.exerciseId, ids)))
  const porEjercicio = new Map(existentes.map((tarjeta) => [tarjeta.exerciseId, tarjeta]))
  let actualizadas = 0

  for (const ejercicio of ejercicios) {
    const calidad = calidadDesdePuntaje(puntajePorId.get(ejercicio.id) ?? 0)
    const actual = porEjercicio.get(ejercicio.id)
    const estado: EstadoSm2 = actual
      ? {
          easeFactor: actual.easeFactor,
          interval: actual.interval,
          repetitions: actual.repetitions,
          failureCount: actual.failureCount,
          nextReview: actual.nextReview,
        }
      : {
          easeFactor: 2.5,
          interval: 0,
          repetitions: 0,
          failureCount: 0,
          nextReview: ahora,
        }
    const nuevo = calcularSm2(estado, calidad, ahora)

    if (actual) {
      await tx
        .update(reviewCards)
        .set({
          easeFactor: nuevo.easeFactor,
          interval: nuevo.interval,
          repetitions: nuevo.repetitions,
          failureCount: nuevo.failureCount,
          nextReview: nuevo.nextReview,
        })
        .where(eq(reviewCards.id, actual.id))
    } else {
      await tx.insert(reviewCards).values({
        userId: usuarioId,
        exerciseId: ejercicio.id,
        easeFactor: nuevo.easeFactor,
        interval: nuevo.interval,
        repetitions: nuevo.repetitions,
        failureCount: nuevo.failureCount,
        nextReview: nuevo.nextReview,
      })
    }

    actualizadas += 1
  }

  // Un salto no cuenta como fallo ni como acierto, pero deja una tarjeta
  // nueva para poder practicar el ejercicio despues en el repaso.
  for (const exerciseId of idsOmitidos) {
    if (porEjercicio.has(exerciseId)) {
      continue
    }

    await tx.insert(reviewCards).values({
      userId: usuarioId,
      exerciseId,
      easeFactor: 2.5,
      interval: 0,
      repetitions: 0,
      failureCount: 0,
      nextReview: ahora,
    })
    actualizadas += 1
  }

  return actualizadas
}

// Un ejercicio se considera superado con el mismo umbral con el que se aprueba
// una leccion.
const UMBRAL_ACIERTO = 80

// Bandeja de errores. Un fallo crea la fila en pendiente o la reabre en
// aprendizaje sumando un intento, y un acierto la resuelve si ya existia. La
// restriccion unica (persona, ejercicio) y el upsert mantienen una sola fila
// por par, asi que reenviar la misma sesion no duplica entradas ni vuelve a
// resolver lo resuelto.
async function actualizarBandejaDeErrores(
  tx: Transaccion,
  usuarioId: string,
  ejercicios: { id: string; lessonId: string }[],
  puntajePorId: Map<string, number>,
  origen: OrigenError,
): Promise<void> {
  if (ejercicios.length === 0) {
    return
  }

  const existentes = await tx
    .select()
    .from(userMistakes)
    .where(
      and(
        eq(userMistakes.userId, usuarioId),
        inArray(
          userMistakes.exerciseId,
          ejercicios.map((ejercicio) => ejercicio.id),
        ),
        isNull(userMistakes.deletedAt),
      ),
    )
  const porEjercicio = new Map(existentes.map((fila) => [fila.exerciseId, fila]))

  for (const ejercicio of ejercicios) {
    const puntaje = puntajePorId.get(ejercicio.id)

    if (puntaje === undefined) {
      continue
    }

    const fila = porEjercicio.get(ejercicio.id)

    if (puntaje >= UMBRAL_ACIERTO) {
      if (!fila || fila.estado === 'resuelto') {
        continue
      }

      await tx
        .update(userMistakes)
        .set({ estado: 'resuelto', aciertos: fila.aciertos + 1 })
        .where(eq(userMistakes.id, fila.id))
      continue
    }

    if (fila) {
      await tx
        .update(userMistakes)
        .set({ estado: 'en_aprendizaje', intentos: fila.intentos + 1 })
        .where(eq(userMistakes.id, fila.id))
      continue
    }

    await tx
      .insert(userMistakes)
      .values({
        userId: usuarioId,
        exerciseId: ejercicio.id,
        lessonId: ejercicio.lessonId,
        estado: 'pendiente',
        origen,
        aciertos: 0,
        intentos: 1,
      })
      // Si otra sesion la creo al mismo tiempo se suma el intento en lugar de
      // fallar.
      .onConflictDoUpdate({
        target: [userMistakes.userId, userMistakes.exerciseId],
        set: { estado: 'en_aprendizaje', intentos: sql`${userMistakes.intentos} + 1` },
      })
  }
}

async function evaluarLogros(tx: Transaccion, usuarioId: string): Promise<LogroDesbloqueado[]> {
  const todos = await tx.select().from(achievements)

  if (todos.length === 0) {
    return []
  }

  const desbloqueados = await tx
    .select({ achievementId: userAchievements.achievementId })
    .from(userAchievements)
    .where(eq(userAchievements.userId, usuarioId))
  const idsDesbloqueados = new Set(desbloqueados.map((fila) => fila.achievementId))
  const pendientes = todos.filter((logro) => !idsDesbloqueados.has(logro.id))

  if (pendientes.length === 0) {
    return []
  }

  const [filaXp] = await tx
    .select({ totalXp: userXp.totalXp, streak: userXp.streak })
    .from(userXp)
    .where(eq(userXp.userId, usuarioId))
    .limit(1)
  const [filaLecciones] = await tx
    .select({ total: count() })
    .from(userProgress)
    .where(and(eq(userProgress.userId, usuarioId), eq(userProgress.completed, true)))
  const [filaRepasos] = await tx
    .select({ total: count() })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, usuarioId), sql`${reviewCards.reviewCount} >= 1`))

  const metricas: Record<string, number> = {
    'lecciones-completadas': filaLecciones?.total ?? 0,
    racha: filaXp?.streak ?? 0,
    'xp-total': filaXp?.totalXp ?? 0,
    repasos: filaRepasos?.total ?? 0,
  }

  const nuevos: LogroDesbloqueado[] = []

  for (const logro of pendientes) {
    const requisito = esquemaRequisitoLogro.safeParse(logro.requirement)

    if (!requisito.success) {
      continue
    }

    const valorActual = metricas[requisito.data.tipo] ?? 0

    if (valorActual >= requisito.data.valor) {
      await tx
        .insert(userAchievements)
        .values({ userId: usuarioId, achievementId: logro.id })
        .onConflictDoNothing()
      nuevos.push({ slug: logro.slug, nombre: logro.name, descripcion: logro.description })
    }
  }

  return nuevos
}

export interface ResumenPractica {
  xpGanado: number
  xpTotal: number
  nivel: number
  racha: number
  congeladaUsada: boolean
  logros: LogroDesbloqueado[]
}

export async function otorgarPracticaEnTransaccion(
  tx: Transaccion,
  usuarioId: string,
  xpOtorgado: number,
): Promise<ResumenPractica> {
  const resumenXp = await actualizarXpYRacha(tx, usuarioId, xpOtorgado)
  const logros = await evaluarLogros(tx, usuarioId)

  return {
    xpGanado: xpOtorgado,
    xpTotal: resumenXp.xpTotal,
    nivel: resumenXp.nivel,
    racha: resumenXp.racha,
    congeladaUsada: resumenXp.congeladaUsada,
    logros,
  }
}

export async function registrarLeccionCompletada(
  usuarioId: string,
  leccionSlug: string,
  resultados: ResultadoEjercicioProgreso[],
): Promise<RegistroLeccion> {
  const baseDeDatos = obtenerBaseDeDatos()

  const filasLeccion = await baseDeDatos
    .select({
      id: lessons.id,
      nivelCefr: lessons.cefrLevel,
      tipo: lessons.tipo,
      courseId: units.courseId,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(and(eq(lessons.slug, leccionSlug), isNull(lessons.deletedAt)))
    .limit(1)

  const leccion = filasLeccion[0]

  if (!leccion) {
    return { estado: 'no-existe' }
  }

  // Las lecciones de chat y de llamada solo se cierran con su modo propio y
  // su veredicto de la IA, nunca con el modo leccion.
  if (!puedeCerrarPorModoLeccion(leccion.tipo)) {
    return { estado: 'datos-invalidos' }
  }

  if (!(await nivelDesbloqueado(usuarioId, leccion.nivelCefr))) {
    return { estado: 'bloqueada' }
  }

  if (!(await intraNivelDesbloqueada(usuarioId, leccion))) {
    return { estado: 'bloqueada' }
  }

  const resumen = await baseDeDatos.transaction(async (tx) => {
    // Se traen todos los ejercicios de la leccion. Las presentaciones no se
    // responden ni se envian desde el cliente, asi que se excluyen del conjunto
    // exigido y del puntaje (calificables).
    const filasEjercicios = await tx
      .select({
        id: exercises.id,
        tipo: exercises.tipo,
        orden: exercises.orden,
        difficulty: exercises.difficulty,
        payload: exercises.payload,
      })
      .from(exercises)
      .where(eq(exercises.lessonId, leccion.id))

    const calificables = ejerciciosCalificables(filasEjercicios)
    const idsPresentacion = new Set(
      filasEjercicios
        .filter((ejercicio) => ejercicio.tipo === 'presentacion')
        .map((ejercicio) => ejercicio.id),
    )
    const resultadosEnviados = resultados.filter(
      (resultado) => !idsPresentacion.has(resultado.ejercicioId),
    )
    const idsRespondidos = resultadosEnviados
      .filter((resultado) => !('omitido' in resultado))
      .map((resultado) => resultado.ejercicioId)
    const idsOmitidos = resultadosEnviados
      .filter((resultado) => 'omitido' in resultado)
      .map((resultado) => resultado.ejercicioId)

    if (idsOmitidos.length > 0 && !permiteOmitidosEnLeccion(leccion.tipo)) {
      return null
    }

    if (!validarConjuntoConOmitidos(calificables, idsRespondidos, idsOmitidos)) {
      return null
    }

    const setOmitidos = new Set(idsOmitidos)
    const respondidos = calificables.filter((ejercicio) => !setOmitidos.has(ejercicio.id))
    const omitidosCalificables = calificables.filter((ejercicio) => setOmitidos.has(ejercicio.id))
    const puntajePorId = calcularPuntajesPorEjercicio(calificables, resultadosEnviados)
    await actualizarFuerzaVocabulario(tx, usuarioId, respondidos, puntajePorId, leccion.id)

    const promedio =
      respondidos.length > 0
        ? Math.round(
            respondidos.reduce(
              (suma, ejercicio) => suma + (puntajePorId.get(ejercicio.id) ?? 0),
              0,
            ) / respondidos.length,
          )
        : 0

    // La prueba de nivel solo se registra aprobada con 80 o mas.
    if (!pruebaNivelAprobada(leccion.tipo, promedio)) {
      return null
    }

    const progresoExistente = await tx.query.userProgress.findFirst({
      where: (campos, operadores) =>
        operadores.and(
          operadores.eq(campos.userId, usuarioId),
          operadores.eq(campos.lessonId, leccion.id),
        ),
    })

    const primeraVez = progresoExistente?.completed !== true
    let xpOtorgado = 0

    if (primeraVez) {
      for (const ejercicio of respondidos) {
        xpOtorgado += calcularXpEjercicio(ejercicio.difficulty, puntajePorId.get(ejercicio.id) ?? 0)
      }

      if (progresoExistente) {
        await tx
          .update(userProgress)
          .set({ completed: true, score: promedio, xp: progresoExistente.xp + xpOtorgado })
          .where(eq(userProgress.id, progresoExistente.id))
      } else {
        await tx.insert(userProgress).values({
          userId: usuarioId,
          lessonId: leccion.id,
          completed: true,
          score: promedio,
          xp: xpOtorgado,
        })
      }
    } else if (progresoExistente && promedio > (progresoExistente.score ?? 0)) {
      await tx
        .update(userProgress)
        .set({ score: mejorPuntaje(progresoExistente.score, promedio) })
        .where(eq(userProgress.id, progresoExistente.id))
    }

    const resumenXp = await actualizarXpYRacha(tx, usuarioId, xpOtorgado)
    const tarjetasActualizadas = await actualizarTarjetasRepaso(
      tx,
      usuarioId,
      respondidos,
      puntajePorId,
      omitidosCalificables,
    )
    await actualizarBandejaDeErrores(
      tx,
      usuarioId,
      respondidos.map((ejercicio) => ({ id: ejercicio.id, lessonId: leccion.id })),
      puntajePorId,
      leccion.tipo === 'prueba-nivel' || leccion.tipo === 'prueba-unidad' ? 'prueba' : 'leccion',
    )
    const logros = await evaluarLogros(tx, usuarioId)

    return {
      xpGanado: xpOtorgado,
      xpTotal: resumenXp.xpTotal,
      nivel: resumenXp.nivel,
      racha: resumenXp.racha,
      congeladaUsada: resumenXp.congeladaUsada,
      tarjetasActualizadas,
      logros,
    }
  })

  if (!resumen) {
    return { estado: 'datos-invalidos' }
  }

  return { estado: 'ok', resumen }
}

// Cierra la leccion cuando la persona aprueba el modo chat. Otorga el mismo
// cierre que completar la leccion (XP, racha y logros) sin reprogramar tarjetas
// de repaso, porque el chat no evalua ejercicios concretos.
export async function registrarChatAprobado(
  usuarioId: string,
  leccionSlug: string,
  puntaje: number,
): Promise<RegistroLeccion> {
  if (puntaje < UMBRAL_APROBACION_CHAT) {
    return { estado: 'datos-invalidos' }
  }

  const baseDeDatos = obtenerBaseDeDatos()

  const filasLeccion = await baseDeDatos
    .select({
      id: lessons.id,
      tipo: lessons.tipo,
      nivelCefr: lessons.cefrLevel,
      courseId: units.courseId,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(and(eq(lessons.slug, leccionSlug), isNull(lessons.deletedAt)))
    .limit(1)

  const leccion = filasLeccion[0]

  if (!leccion) {
    return { estado: 'no-existe' }
  }

  // El modo chat solo cierra lecciones de chat: las demas se completan con
  // sus ejercicios por el modo leccion.
  if (leccion.tipo !== 'chat') {
    return { estado: 'datos-invalidos' }
  }

  if (!(await nivelDesbloqueado(usuarioId, leccion.nivelCefr))) {
    return { estado: 'bloqueada' }
  }

  if (!(await intraNivelDesbloqueada(usuarioId, leccion))) {
    return { estado: 'bloqueada' }
  }

  const resumen = await baseDeDatos.transaction(async (tx) => {
    const filasEjercicios = await tx
      .select({ id: exercises.id, difficulty: exercises.difficulty })
      .from(exercises)
      .where(eq(exercises.lessonId, leccion.id))

    const progresoExistente = await tx.query.userProgress.findFirst({
      where: (campos, operadores) =>
        operadores.and(
          operadores.eq(campos.userId, usuarioId),
          operadores.eq(campos.lessonId, leccion.id),
        ),
    })

    const primeraVez = progresoExistente?.completed !== true
    let xpOtorgado = 0

    if (primeraVez) {
      for (const ejercicio of filasEjercicios) {
        xpOtorgado += calcularXpEjercicio(ejercicio.difficulty, puntaje)
      }

      if (progresoExistente) {
        await tx
          .update(userProgress)
          .set({ completed: true, score: puntaje, xp: progresoExistente.xp + xpOtorgado })
          .where(eq(userProgress.id, progresoExistente.id))
      } else {
        await tx.insert(userProgress).values({
          userId: usuarioId,
          lessonId: leccion.id,
          completed: true,
          score: puntaje,
          xp: xpOtorgado,
        })
      }
    } else if (progresoExistente && puntaje > (progresoExistente.score ?? 0)) {
      await tx
        .update(userProgress)
        .set({ score: mejorPuntaje(progresoExistente.score, puntaje) })
        .where(eq(userProgress.id, progresoExistente.id))
    }

    const resumenXp = await actualizarXpYRacha(tx, usuarioId, xpOtorgado)
    const logros = await evaluarLogros(tx, usuarioId)

    return {
      xpGanado: xpOtorgado,
      xpTotal: resumenXp.xpTotal,
      nivel: resumenXp.nivel,
      racha: resumenXp.racha,
      congeladaUsada: resumenXp.congeladaUsada,
      tarjetasActualizadas: 0,
      logros,
    }
  })

  return { estado: 'ok', resumen }
}

// Cierra la leccion cuando la persona aprueba la llamada con la IA. Otorga el
// mismo cierre que completar la leccion (XP solo la primera vez, racha y
// logros) sin reprogramar tarjetas de repaso, porque la llamada no evalua
// ejercicios concretos. Espejo del modo chat del progreso.
export async function registrarLlamadaAprobada(
  usuarioId: string,
  leccionSlug: string,
  puntaje: number,
): Promise<RegistroLeccion> {
  if (puntaje < UMBRAL_APROBACION_LLAMADA) {
    return { estado: 'datos-invalidos' }
  }

  const baseDeDatos = obtenerBaseDeDatos()

  const filasLeccion = await baseDeDatos
    .select({
      id: lessons.id,
      tipo: lessons.tipo,
      nivelCefr: lessons.cefrLevel,
      courseId: units.courseId,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(and(eq(lessons.slug, leccionSlug), isNull(lessons.deletedAt)))
    .limit(1)

  const leccion = filasLeccion[0]

  if (!leccion) {
    return { estado: 'no-existe' }
  }

  // El modo llamada solo cierra lecciones de llamada: las demas se completan
  // con sus ejercicios por el modo leccion.
  if (leccion.tipo !== 'llamada') {
    return { estado: 'datos-invalidos' }
  }

  if (!(await nivelDesbloqueado(usuarioId, leccion.nivelCefr))) {
    return { estado: 'bloqueada' }
  }

  if (!(await intraNivelDesbloqueada(usuarioId, leccion))) {
    return { estado: 'bloqueada' }
  }

  const resumen = await baseDeDatos.transaction(async (tx) => {
    const filasEjercicios = await tx
      .select({ id: exercises.id, difficulty: exercises.difficulty })
      .from(exercises)
      .where(eq(exercises.lessonId, leccion.id))

    const progresoExistente = await tx.query.userProgress.findFirst({
      where: (campos, operadores) =>
        operadores.and(
          operadores.eq(campos.userId, usuarioId),
          operadores.eq(campos.lessonId, leccion.id),
        ),
    })

    const primeraVez = progresoExistente?.completed !== true
    let xpOtorgado = 0

    if (primeraVez) {
      for (const ejercicio of filasEjercicios) {
        xpOtorgado += calcularXpEjercicio(ejercicio.difficulty, puntaje)
      }

      if (progresoExistente) {
        await tx
          .update(userProgress)
          .set({ completed: true, score: puntaje, xp: progresoExistente.xp + xpOtorgado })
          .where(eq(userProgress.id, progresoExistente.id))
      } else {
        await tx.insert(userProgress).values({
          userId: usuarioId,
          lessonId: leccion.id,
          completed: true,
          score: puntaje,
          xp: xpOtorgado,
        })
      }
    } else if (progresoExistente && puntaje > (progresoExistente.score ?? 0)) {
      await tx
        .update(userProgress)
        .set({ score: mejorPuntaje(progresoExistente.score, puntaje) })
        .where(eq(userProgress.id, progresoExistente.id))
    }

    const resumenXp = await actualizarXpYRacha(tx, usuarioId, xpOtorgado)
    const logros = await evaluarLogros(tx, usuarioId)

    return {
      xpGanado: xpOtorgado,
      xpTotal: resumenXp.xpTotal,
      nivel: resumenXp.nivel,
      racha: resumenXp.racha,
      congeladaUsada: resumenXp.congeladaUsada,
      tarjetasActualizadas: 0,
      logros,
    }
  })

  return { estado: 'ok', resumen }
}

export async function registrarRepaso(
  usuarioId: string,
  resultados: ResultadoEjercicioProgreso[],
): Promise<ResumenProgreso> {
  const baseDeDatos = obtenerBaseDeDatos()

  return baseDeDatos.transaction(async (tx) => {
    const ahora = new Date()
    const resultadosRespondidos = resultados.filter((resultado) => !('omitido' in resultado))

    if (resultadosRespondidos.length === 0) {
      const filaXp = await tx.query.userXp.findFirst({
        where: (campos, operadores) => operadores.eq(campos.userId, usuarioId),
      })
      const totalXp = filaXp?.totalXp ?? 0

      return {
        xpGanado: 0,
        xpTotal: totalXp,
        nivel: calcularNivel(totalXp).nivel,
        racha: filaXp?.streak ?? 0,
        congeladaUsada: false,
        tarjetasActualizadas: 0,
        logros: [],
      }
    }

    const filasEjercicios = await tx
      .select({
        id: exercises.id,
        tipo: exercises.tipo,
        orden: exercises.orden,
        difficulty: exercises.difficulty,
        payload: exercises.payload,
        lessonId: exercises.lessonId,
      })
      .from(exercises)
      .where(
        inArray(
          exercises.id,
          resultadosRespondidos.map((resultado) => resultado.ejercicioId),
        ),
      )

    const puntajePorId = calcularPuntajesPorEjercicio(filasEjercicios, resultadosRespondidos)
    await actualizarFuerzaVocabulario(
      tx,
      usuarioId,
      filasEjercicios,
      puntajePorId,
      filasEjercicios[0]?.lessonId ?? '',
    )

    // Se reprograman todas las tarjetas que la persona acaba de practicar,
    // esten o no vencidas: la sesion puede incluir tarjetas nuevas y de
    // revision anticipada, y su respuesta debe contar igual.
    const tarjetas = await tx
      .select()
      .from(reviewCards)
      .where(
        and(
          eq(reviewCards.userId, usuarioId),
          inArray(
            reviewCards.exerciseId,
            filasEjercicios.map((fila) => fila.id),
          ),
        ),
      )

    const aRepasar = tarjetas.filter((tarjeta) => puntajePorId.has(tarjeta.exerciseId))

    for (const tarjeta of aRepasar) {
      const puntaje = puntajePorId.get(tarjeta.exerciseId) ?? 0
      const estado: EstadoSm2 = {
        easeFactor: tarjeta.easeFactor,
        interval: tarjeta.interval,
        repetitions: tarjeta.repetitions,
        failureCount: tarjeta.failureCount,
        nextReview: tarjeta.nextReview,
      }
      const nuevo = calcularSm2(estado, calidadDesdePuntaje(puntaje), ahora)

      await tx
        .update(reviewCards)
        .set({
          easeFactor: nuevo.easeFactor,
          interval: nuevo.interval,
          repetitions: nuevo.repetitions,
          failureCount: nuevo.failureCount,
          nextReview: nuevo.nextReview,
          reviewCount: tarjeta.reviewCount + 1,
        })
        .where(eq(reviewCards.id, tarjeta.id))
    }

    // El repaso consume la bandeja de errores: acertar resuelve la entrada y
    // fallar la reabre con un intento mas.
    await actualizarBandejaDeErrores(tx, usuarioId, filasEjercicios, puntajePorId, 'repaso')

    const resumenXp = await actualizarXpYRacha(tx, usuarioId, 0)
    const logros = await evaluarLogros(tx, usuarioId)

    return {
      xpGanado: 0,
      xpTotal: resumenXp.xpTotal,
      nivel: resumenXp.nivel,
      racha: resumenXp.racha,
      congeladaUsada: resumenXp.congeladaUsada,
      tarjetasActualizadas: aRepasar.length,
      logros,
    }
  })
}

export async function obtenerEjerciciosParaRepaso(
  usuarioId: string,
  limite: number,
): Promise<RepasoPendiente> {
  const baseDeDatos = obtenerBaseDeDatos()

  const pendientes = await baseDeDatos
    .select({ exerciseId: reviewCards.exerciseId })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, usuarioId), lte(reviewCards.nextReview, new Date())))
    .orderBy(desc(reviewCards.failureCount), reviewCards.nextReview)
    .limit(limite)

  if (pendientes.length === 0) {
    return { ejercicios: [], nivelCefr: 'A1' }
  }

  const filas = await baseDeDatos
    .select({
      id: exercises.id,
      tipo: exercises.tipo,
      orden: exercises.orden,
      payload: exercises.payload,
      cefrLevel: exercises.cefrLevel,
    })
    .from(exercises)
    .where(
      inArray(
        exercises.id,
        pendientes.map((tarjeta) => tarjeta.exerciseId),
      ),
    )

  const porId = new Map(filas.map((fila) => [fila.id, fila]))
  const ejerciciosRepaso: EjercicioReproducible[] = []
  let nivelCefr: NivelCEFR = 'A1'

  for (const tarjeta of pendientes) {
    const fila = porId.get(tarjeta.exerciseId)

    if (!fila) {
      continue
    }

    const ejercicio = construirEjercicio(fila)

    if (ejercicio) {
      ejerciciosRepaso.push(ejercicio)
      nivelCefr = fila.cefrLevel
    }
  }

  return { ejercicios: ejerciciosRepaso, nivelCefr }
}

// Sesion "Practicar errores": toma de la bandeja los ejercicios que todavia no
// estan resueltos, los mas fallados primero. Se guarda igual que el repaso, y
// un acierto deja la entrada resuelta.
export async function obtenerEjerciciosParaErrores(
  usuarioId: string,
  limite: number,
): Promise<RepasoPendiente> {
  const baseDeDatos = obtenerBaseDeDatos()

  const bandeja = await baseDeDatos
    .select({ exerciseId: userMistakes.exerciseId })
    .from(userMistakes)
    .where(
      and(
        eq(userMistakes.userId, usuarioId),
        isNull(userMistakes.deletedAt),
        ne(userMistakes.estado, 'resuelto'),
      ),
    )
    .orderBy(desc(userMistakes.intentos), userMistakes.createdAt)
    .limit(limite)

  if (bandeja.length === 0) {
    return { ejercicios: [], nivelCefr: 'A1' }
  }

  const filas = await baseDeDatos
    .select({
      id: exercises.id,
      tipo: exercises.tipo,
      orden: exercises.orden,
      payload: exercises.payload,
      cefrLevel: exercises.cefrLevel,
    })
    .from(exercises)
    .where(
      inArray(
        exercises.id,
        bandeja.map((fila) => fila.exerciseId),
      ),
    )

  const porId = new Map(filas.map((fila) => [fila.id, fila]))
  const ejerciciosError: EjercicioReproducible[] = []
  let nivelCefr: NivelCEFR = 'A1'

  for (const entrada of bandeja) {
    const fila = porId.get(entrada.exerciseId)

    if (!fila) {
      continue
    }

    const ejercicio = construirEjercicio(fila)

    if (ejercicio) {
      ejerciciosError.push(ejercicio)
      nivelCefr = fila.cefrLevel
    }
  }

  return { ejercicios: ejerciciosError, nivelCefr }
}

// Precision reciente: promedio de las ultimas cinco lecciones cerradas. Con
// pocos datos se usa un valor neutro para no sesgar la mezcla.
async function obtenerPrecisionReciente(usuarioId: string): Promise<number> {
  const baseDeDatos = obtenerBaseDeDatos()
  const filas = await baseDeDatos
    .select({ score: userProgress.score })
    .from(userProgress)
    .where(and(eq(userProgress.userId, usuarioId), eq(userProgress.completed, true)))
    .orderBy(desc(userProgress.updatedAt))
    .limit(5)

  if (filas.length === 0) {
    return 80
  }

  return Math.round(filas.reduce((suma, fila) => suma + fila.score, 0) / filas.length)
}

// Mezcla estable: recorre los grupos en orden y toma un elemento de cada uno.
// No aleatoriza, asi que dos sesiones con los mismos datos mantienen el orden.
function intercalarEstable(grupos: string[][]): string[] {
  const resultado: string[] = []
  const maximo = Math.max(...grupos.map((grupo) => grupo.length), 0)

  for (let indice = 0; indice < maximo; indice += 1) {
    for (const grupo of grupos) {
      const elemento = grupo[indice]

      if (elemento) {
        resultado.push(elemento)
      }
    }
  }

  return resultado
}

// Sesion combinada: errores pendientes, tarjetas vencidas y tarjetas nuevas
// (todavia sin repasar). La mezcla se ajusta con la precision reciente: con
// menos acierto pesan mas los errores y lo vencido; con mas acierto entra mas
// material nuevo. Se guarda igual que el repaso.
export async function obtenerEjerciciosParaSesion(
  usuarioId: string,
  limite: number,
  soloDebiles = false,
): Promise<RepasoPendiente> {
  if (limite <= 0) {
    return { ejercicios: [], nivelCefr: 'A1' }
  }

  const baseDeDatos = obtenerBaseDeDatos()
  const ahora = new Date()

  const [bandejaErrores, pendientesVencidos, pendientesNuevos, precision] = await Promise.all([
    baseDeDatos
      .select({ exerciseId: userMistakes.exerciseId })
      .from(userMistakes)
      .where(
        and(
          eq(userMistakes.userId, usuarioId),
          isNull(userMistakes.deletedAt),
          ne(userMistakes.estado, 'resuelto'),
        ),
      )
      .orderBy(desc(userMistakes.intentos), userMistakes.createdAt)
      .limit(limite),
    baseDeDatos
      .select({ exerciseId: reviewCards.exerciseId })
      .from(reviewCards)
      .where(
        and(
          eq(reviewCards.userId, usuarioId),
          lte(reviewCards.nextReview, ahora),
          gt(reviewCards.reviewCount, 0),
        ),
      )
      .orderBy(desc(reviewCards.failureCount), reviewCards.nextReview)
      .limit(limite),
    baseDeDatos
      .select({ exerciseId: reviewCards.exerciseId })
      .from(reviewCards)
      .where(
        and(
          eq(reviewCards.userId, usuarioId),
          lte(reviewCards.nextReview, ahora),
          eq(reviewCards.reviewCount, 0),
        ),
      )
      .orderBy(asc(reviewCards.nextReview))
      .limit(limite),
    obtenerPrecisionReciente(usuarioId),
  ])

  // Con el filtro de vocabulario debil solo se sirven ejercicios que contienen
  // al menos una palabra clasificada como WEAK.
  let permitidos: Set<string> | null = null

  if (soloDebiles) {
    const debiles = await baseDeDatos
      .select({ exerciseId: vocabularyStrength.exerciseId })
      .from(vocabularyStrength)
      .where(and(eq(vocabularyStrength.userId, usuarioId), eq(vocabularyStrength.strength, 'WEAK')))

    permitidos = new Set(debiles.map((fila) => fila.exerciseId))

    if (permitidos.size === 0) {
      return { ejercicios: [], nivelCefr: 'A1' }
    }
  }

  const vistos = new Set<string>()
  const agregar = (filas: { exerciseId: string }[]): string[] => {
    const ids: string[] = []

    for (const fila of filas) {
      if (vistos.has(fila.exerciseId)) {
        continue
      }

      if (permitidos !== null && !permitidos.has(fila.exerciseId)) {
        continue
      }

      vistos.add(fila.exerciseId)
      ids.push(fila.exerciseId)
    }

    return ids
  }

  const fallados = agregar(bandejaErrores)
  const vencidos = agregar(pendientesVencidos)
  const nuevos = agregar(pendientesNuevos)

  // Mas repaso cuando el acierto reciente es bajo y mas material nuevo cuando
  // es alto. El total nunca supera el limite de la sesion.
  const porcentajeNuevos = precision < 70 ? 0.2 : precision < 85 ? 0.35 : 0.5
  const cupoNuevos = Math.min(nuevos.length, Math.max(1, Math.round(limite * porcentajeNuevos)))
  const resto = limite - cupoNuevos
  const porcentajeErrores = precision < 70 ? 0.7 : 0.55
  const cupoFallados = Math.min(fallados.length, Math.ceil(resto * porcentajeErrores))
  const cupoVencidos = Math.min(vencidos.length, resto - cupoFallados)
  const tomadosFallados = fallados.slice(0, cupoFallados)
  const tomadosVencidos = vencidos.slice(0, cupoVencidos)
  const tomadosNuevos = nuevos.slice(0, cupoNuevos)
  let restante = Math.max(
    limite - tomadosFallados.length - tomadosVencidos.length - tomadosNuevos.length,
    0,
  )

  // Si sobra espacio, se completa con lo vencido, luego lo nuevo y, al final,
  // con los errores que quedaron fuera del cupo.
  for (const id of vencidos.slice(cupoVencidos)) {
    if (restante === 0) {
      break
    }

    tomadosVencidos.push(id)
    restante -= 1
  }

  for (const id of nuevos.slice(cupoNuevos)) {
    if (restante === 0) {
      break
    }

    tomadosNuevos.push(id)
    restante -= 1
  }

  for (const id of fallados.slice(cupoFallados)) {
    if (restante === 0) {
      break
    }

    tomadosFallados.push(id)
    restante -= 1
  }

  const idsUnicos = intercalarEstable([tomadosFallados, tomadosVencidos, tomadosNuevos])

  if (idsUnicos.length === 0) {
    return { ejercicios: [], nivelCefr: 'A1' }
  }

  const filas = await baseDeDatos
    .select({
      id: exercises.id,
      tipo: exercises.tipo,
      orden: exercises.orden,
      payload: exercises.payload,
      cefrLevel: exercises.cefrLevel,
    })
    .from(exercises)
    .where(inArray(exercises.id, idsUnicos))

  const porId = new Map(filas.map((fila) => [fila.id, fila]))
  const ejerciciosSesion: EjercicioReproducible[] = []
  let nivelCefr: NivelCEFR = 'A1'

  for (const id of idsUnicos) {
    const fila = porId.get(id)

    if (!fila) {
      continue
    }

    const ejercicio = construirEjercicio(fila)

    if (ejercicio) {
      ejerciciosSesion.push(ejercicio)
      nivelCefr = fila.cefrLevel
    }
  }

  return { ejercicios: ejerciciosSesion, nivelCefr }
}

export async function leccionCompletada(usuarioId: string, lessonId: string): Promise<boolean> {
  const baseDeDatos = obtenerBaseDeDatos()

  const [fila] = await baseDeDatos
    .select({ lessonId: userProgress.lessonId })
    .from(userProgress)
    .where(
      and(
        eq(userProgress.userId, usuarioId),
        eq(userProgress.lessonId, lessonId),
        eq(userProgress.completed, true),
      ),
    )
    .limit(1)

  return fila !== undefined
}

// Ejercicios para "revisar mis competencias": primero lo fallado y, si falta,
// lo mas debil por easeFactor. No borra progreso ni puntaje historico.
export async function obtenerEjerciciosParaRevision(
  usuarioId: string,
  lessonId: string,
  limite = 8,
): Promise<EjercicioReproducible[]> {
  const baseDeDatos = obtenerBaseDeDatos()

  const errores = await baseDeDatos
    .select({ id: userMistakes.exerciseId })
    .from(userMistakes)
    .innerJoin(exercises, eq(userMistakes.exerciseId, exercises.id))
    .where(
      and(
        eq(userMistakes.userId, usuarioId),
        eq(exercises.lessonId, lessonId),
        isNull(userMistakes.deletedAt),
        ne(userMistakes.estado, 'resuelto'),
      ),
    )
    .orderBy(desc(userMistakes.intentos))
    .limit(limite)

  const ids: string[] = errores.map((fila) => fila.id)

  if (ids.length < limite) {
    const debiles = await baseDeDatos
      .select({ id: reviewCards.exerciseId })
      .from(reviewCards)
      .innerJoin(exercises, eq(reviewCards.exerciseId, exercises.id))
      .where(
        and(
          eq(reviewCards.userId, usuarioId),
          eq(exercises.lessonId, lessonId),
          ids.length > 0 ? notInArray(reviewCards.exerciseId, ids) : undefined,
        ),
      )
      .orderBy(asc(reviewCards.easeFactor), desc(reviewCards.failureCount))
      .limit(limite - ids.length)

    ids.push(...debiles.map((fila) => fila.id))
  }

  if (ids.length === 0) {
    return []
  }

  const filas = await baseDeDatos
    .select({
      id: exercises.id,
      tipo: exercises.tipo,
      orden: exercises.orden,
      payload: exercises.payload,
    })
    .from(exercises)
    .where(inArray(exercises.id, ids))

  const porId = new Map(filas.map((fila) => [fila.id, fila]))

  return ids.flatMap((id) => {
    const fila = porId.get(id)

    if (!fila) {
      return []
    }

    const ejercicio = construirEjercicio(fila)
    return ejercicio ? [ejercicio] : []
  })
}

// Unas pocas tarjetas vencidas para intercalar dentro de una leccion. Se
// excluyen los ejercicios de la propia leccion para no duplicar contenido.
export async function obtenerRepasoIntercalado(
  usuarioId: string,
  excluir: string[],
  limite = 2,
): Promise<EjercicioReproducible[]> {
  const baseDeDatos = obtenerBaseDeDatos()
  const ahora = new Date()

  const filas = await baseDeDatos
    .select({
      id: exercises.id,
      tipo: exercises.tipo,
      orden: exercises.orden,
      payload: exercises.payload,
    })
    .from(reviewCards)
    .innerJoin(exercises, eq(reviewCards.exerciseId, exercises.id))
    .where(
      and(
        eq(reviewCards.userId, usuarioId),
        lte(reviewCards.nextReview, ahora),
        excluir.length > 0 ? notInArray(reviewCards.exerciseId, excluir) : undefined,
      ),
    )
    .orderBy(desc(reviewCards.failureCount), reviewCards.nextReview)
    .limit(limite)

  return filas.flatMap((fila) => {
    const ejercicio = construirEjercicio(fila)
    return ejercicio ? [ejercicio] : []
  })
}

// Reprograma una tarjeta respondida como interludio dentro de una leccion. No
// toca XP ni el cierre de la leccion: solo el SM-2 de esa tarjeta.
export async function registrarRespuestaRepaso(
  usuarioId: string,
  ejercicioId: string,
  puntaje: number,
): Promise<boolean> {
  const baseDeDatos = obtenerBaseDeDatos()

  return baseDeDatos.transaction(async (tx) => {
    const [tarjeta] = await tx
      .select()
      .from(reviewCards)
      .where(and(eq(reviewCards.userId, usuarioId), eq(reviewCards.exerciseId, ejercicioId)))
      .limit(1)

    if (!tarjeta) {
      return false
    }

    const siguiente = calcularSm2(
      {
        easeFactor: tarjeta.easeFactor,
        interval: tarjeta.interval,
        repetitions: tarjeta.repetitions,
        failureCount: tarjeta.failureCount,
        nextReview: tarjeta.nextReview,
      },
      calidadDesdePuntaje(puntaje),
      new Date(),
    )

    await tx
      .update(reviewCards)
      .set({
        easeFactor: siguiente.easeFactor,
        interval: siguiente.interval,
        repetitions: siguiente.repetitions,
        failureCount: siguiente.failureCount,
        nextReview: siguiente.nextReview,
        reviewCount: sql`${reviewCards.reviewCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(reviewCards.id, tarjeta.id))

    return true
  })
}

export async function contarPalabrasDebiles(usuarioId: string): Promise<number> {
  const baseDeDatos = obtenerBaseDeDatos()

  const [fila] = await baseDeDatos
    .select({ total: count() })
    .from(vocabularyStrength)
    .where(and(eq(vocabularyStrength.userId, usuarioId), eq(vocabularyStrength.strength, 'WEAK')))

  return fila?.total ?? 0
}

// Conteo de la bandeja para la seccion de /repasos.
export async function contarErroresPendientes(usuarioId: string): Promise<number> {
  const baseDeDatos = obtenerBaseDeDatos()

  const [fila] = await baseDeDatos
    .select({ total: count() })
    .from(userMistakes)
    .where(
      and(
        eq(userMistakes.userId, usuarioId),
        isNull(userMistakes.deletedAt),
        ne(userMistakes.estado, 'resuelto'),
      ),
    )

  return fila?.total ?? 0
}

export async function obtenerEstadisticas(usuarioId: string): Promise<EstadisticasUsuario> {
  const baseDeDatos = obtenerBaseDeDatos()

  const [filaXp] = await baseDeDatos
    .select({ totalXp: userXp.totalXp, streak: userXp.streak })
    .from(userXp)
    .where(eq(userXp.userId, usuarioId))
    .limit(1)

  const [filaProgreso] = await baseDeDatos
    .select({
      completadas: count(),
      promedio: sql<number>`coalesce(round(avg(${userProgress.score})), 0)::int`,
    })
    .from(userProgress)
    .where(and(eq(userProgress.userId, usuarioId), eq(userProgress.completed, true)))

  const [filaRepasos] = await baseDeDatos
    .select({ total: count() })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, usuarioId), lte(reviewCards.nextReview, new Date())))

  const filasLogros = await baseDeDatos
    .select({
      slug: achievements.slug,
      nombre: achievements.name,
      descripcion: achievements.description,
      desbloqueadoEn: userAchievements.unlockedAt,
    })
    .from(achievements)
    .leftJoin(
      userAchievements,
      and(
        eq(userAchievements.achievementId, achievements.id),
        eq(userAchievements.userId, usuarioId),
      ),
    )
    .orderBy(achievements.slug)

  const totalXp = filaXp?.totalXp ?? 0

  return {
    totalXp,
    nivel: calcularNivel(totalXp).nivel,
    racha: filaXp?.streak ?? 0,
    leccionesCompletadas: filaProgreso?.completadas ?? 0,
    precisionPromedio: filaProgreso?.promedio ?? 0,
    repasosPendientes: filaRepasos?.total ?? 0,
    logros: filasLogros.map((fila) => ({
      slug: fila.slug,
      nombre: fila.nombre,
      descripcion: fila.descripcion,
      desbloqueado: fila.desbloqueadoEn !== null,
      desbloqueadoEn: fila.desbloqueadoEn,
    })),
  }
}

export interface PreferenciasActualizables {
  metaDiariaMinutos?: number
  modoGramaticaProfunda?: boolean
  diasEstudio?: string
  minutosSesion?: number
}

export interface PreferenciasUsuario {
  metaDiariaMinutos: number
  modoGramaticaProfunda: boolean
  diasEstudio: string
  minutosSesion: number
}

function normalizarMetaDiaria(minutos: number): number {
  return minutos === 5 || minutos === 10 || minutos === 15 ? minutos : 5
}

function normalizarMinutosSesion(minutos: number): number {
  return minutos === 5 || minutos === 10 || minutos === 15 || minutos === 20 ? minutos : 10
}

export async function actualizarPreferencias(
  usuarioId: string,
  datos: PreferenciasActualizables,
): Promise<PreferenciasUsuario> {
  const baseDeDatos = obtenerBaseDeDatos()
  const cambios: {
    dailyGoalMinutes?: number
    deepGrammarMode?: boolean
    diasEstudio?: string
    minutosSesion?: number
  } = {}

  // Solo se escriben los campos recibidos, para que dos tarjetas de ajustes que
  // guardan a la vez no se pisen entre si.
  if (datos.metaDiariaMinutos !== undefined) {
    cambios.dailyGoalMinutes = normalizarMetaDiaria(datos.metaDiariaMinutos)
  }

  if (datos.modoGramaticaProfunda !== undefined) {
    cambios.deepGrammarMode = datos.modoGramaticaProfunda
  }

  if (datos.diasEstudio !== undefined) {
    cambios.diasEstudio = serializarDiasEstudio(normalizarDiasEstudio(datos.diasEstudio))
  }

  if (datos.minutosSesion !== undefined) {
    cambios.minutosSesion = normalizarMinutosSesion(datos.minutosSesion)
  }

  const columnas = {
    dailyGoalMinutes: userXp.dailyGoalMinutes,
    deepGrammarMode: userXp.deepGrammarMode,
    diasEstudio: userXp.diasEstudio,
    minutosSesion: userXp.minutosSesion,
  }

  // Upsert por persona: crea la fila si no existe y, si existe, solo toca los
  // campos recibidos. La restriccion unica de user_xp resuelve la carrera.
  const [fila] = await baseDeDatos
    .insert(userXp)
    .values({ userId: usuarioId, ...cambios })
    .onConflictDoUpdate({
      target: userXp.userId,
      set: { ...cambios, updatedAt: new Date() },
    })
    .returning(columnas)

  return {
    metaDiariaMinutos: normalizarMetaDiaria(fila?.dailyGoalMinutes ?? 5),
    modoGramaticaProfunda: fila?.deepGrammarMode ?? false,
    diasEstudio: serializarDiasEstudio(normalizarDiasEstudio(fila?.diasEstudio)),
    minutosSesion: normalizarMinutosSesion(fila?.minutosSesion ?? 10),
  }
}
