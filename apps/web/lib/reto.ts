import { NIVELES_CEFR, XP_POR_RETO } from '@lingua/config'
import {
  freeTextMistakes,
  grammarRules,
  lessonGrammar,
  lessons,
  userProgress,
  weeklyChallenges,
  type BaseDeDatos,
} from '@lingua/db'
import type { MetadataProveedorIa, NivelCEFR } from '@lingua/types'
import { and, asc, desc, eq, isNull, lte, sql } from 'drizzle-orm'
import { Temporal } from 'temporal-polyfill'

import { obtenerBaseDeDatos } from './base-de-datos'
import { construirFilasErrorTexto } from './errores-texto'
import { ejecutarCascada } from './ia/cascada'
import { esquemaResultadoRetoIa } from './ia/esquemas'
import { generarReto } from './ia/generar'
import { obtenerNivelAlcanzado, obtenerUsuarioXp } from './panel'
import { otorgarPracticaEnTransaccion } from './progreso'
import { fechaLocal, lunesDeSemana, zonaHorariaSegura } from './proteccion-racha'
import { consignaRetoPorFormato, formatoRetoPorNivel, type FormatoReto } from './reto-normalizacion'
import { META_DOMINIO_RETO, type DominioReto, type OracionReto, type Reto } from './reto-esquemas'

const ORIGEN_SEMANAS = '2025-01-06'
// Puntaje minimo del reto para cobrar la mision semanal de puntos de proteccion.
export const PUNTAJE_MINIMO_MISION_RETO = 60

function semanaActualEnZona(zona: string): string {
  const hoy = fechaLocal(Temporal.Now.instant(), zonaHorariaSegura(zona))
  return lunesDeSemana(hoy).toString()
}

interface ReglaResumen {
  id: string
  slug: string
  name: string
  formula: string
}

async function consultarReglas(
  baseDeDatos: BaseDeDatos,
  usuarioId: string,
  nivel: NivelCEFR | null,
): Promise<ReglaResumen[]> {
  const filas = await baseDeDatos
    .select({
      id: grammarRules.id,
      slug: grammarRules.slug,
      name: grammarRules.name,
      formula: grammarRules.formula,
      orden: grammarRules.orden,
    })
    .from(userProgress)
    .innerJoin(lessons, eq(userProgress.lessonId, lessons.id))
    .innerJoin(lessonGrammar, eq(lessonGrammar.lessonId, lessons.id))
    .innerJoin(grammarRules, eq(lessonGrammar.grammarRuleId, grammarRules.id))
    .where(
      and(
        eq(userProgress.userId, usuarioId),
        eq(userProgress.completed, true),
        isNull(grammarRules.deletedAt),
        nivel ? eq(grammarRules.cefrLevel, nivel) : undefined,
      ),
    )
    .orderBy(asc(grammarRules.orden), asc(grammarRules.name))

  const unicas = new Map<string, ReglaResumen>()

  for (const fila of filas) {
    if (!unicas.has(fila.id)) {
      unicas.set(fila.id, {
        id: fila.id,
        slug: fila.slug,
        name: fila.name,
        formula: fila.formula,
      })
    }
  }

  return [...unicas.values()]
}

async function obtenerReglasAprendidas(
  baseDeDatos: BaseDeDatos,
  usuarioId: string,
  nivel: NivelCEFR,
): Promise<ReglaResumen[]> {
  const delNivel = await consultarReglas(baseDeDatos, usuarioId, nivel)

  if (delNivel.length > 0) {
    return delNivel
  }

  const indice = NIVELES_CEFR.indexOf(nivel)
  const anterior = indice > 0 ? NIVELES_CEFR[indice - 1] : undefined

  if (anterior) {
    const delAnterior = await consultarReglas(baseDeDatos, usuarioId, anterior)

    if (delAnterior.length > 0) {
      return delAnterior
    }
  }

  // Fallback historico: si la persona no tiene reglas en su nivel ni en el
  // anterior, se conserva la rotacion entre todas las reglas aprendidas.
  return consultarReglas(baseDeDatos, usuarioId, null)
}

function elegirReglaDeLaSemana(semana: string, reglas: ReglaResumen[]): ReglaResumen {
  const dias = Temporal.PlainDate.from(semana).since(Temporal.PlainDate.from(ORIGEN_SEMANAS)).days
  const indice = ((Math.floor(dias / 7) % reglas.length) + reglas.length) % reglas.length
  return reglas[indice] as ReglaResumen
}

interface FilaReto {
  id: string
  weekStart: string
  status: string
  sentences: unknown[]
  score: number | null
  feedback: string | null
  grammarRuleId: string | null
}

function mapearReto(
  fila: FilaReto,
  regla: ReglaResumen | null,
  formato: FormatoReto,
  dominio: DominioReto,
): Reto {
  const oraciones = Array.isArray(fila.sentences) ? (fila.sentences as OracionReto[]) : []

  return {
    semana: fila.weekStart,
    estado: fila.status === 'completado' ? 'completado' : 'pendiente',
    reglaNombre: regla?.name ?? 'Regla de la semana',
    reglaSlug: regla?.slug ?? '',
    reglaFormula: regla?.formula ?? '',
    formato,
    consigna: consignaRetoPorFormato(formato),
    oraciones,
    puntaje: fila.score,
    resumen: fila.feedback,
    dominio,
  }
}

function dominioVacio(): DominioReto {
  return { dominadas: 0, meta: META_DOMINIO_RETO, constanciaSemanas: 0 }
}

// El dominio mira solo los retos de la misma regla: cuenta cuantas veces
// seguidas se completo cuando le toco aparecer, sin mezclar reglas distintas.
// La constancia suma semanas consecutivas completadas, sea cual sea la regla.
async function calcularDominioReto(
  baseDeDatos: BaseDeDatos,
  usuarioId: string,
  semana: string,
  reglaId: string,
): Promise<DominioReto> {
  const filas = await baseDeDatos
    .select({
      weekStart: weeklyChallenges.weekStart,
      status: weeklyChallenges.status,
      grammarRuleId: weeklyChallenges.grammarRuleId,
    })
    .from(weeklyChallenges)
    .where(and(eq(weeklyChallenges.userId, usuarioId), lte(weeklyChallenges.weekStart, semana)))
    .orderBy(desc(weeklyChallenges.weekStart))

  const porSemana = new Map(filas.map((fila) => [fila.weekStart, fila]))
  let dominadas = 0

  for (const fila of filas) {
    if (fila.grammarRuleId !== reglaId) {
      continue
    }

    // El reto de esta semana todavia pendiente no rompe la racha de dominio.
    if (fila.weekStart === semana && fila.status !== 'completado') {
      continue
    }

    if (fila.status !== 'completado') {
      break
    }

    dominadas += 1

    if (dominadas >= META_DOMINIO_RETO) {
      break
    }
  }

  let esperado = Temporal.PlainDate.from(semana)
  const actual = porSemana.get(semana)

  if (!actual || actual.status !== 'completado') {
    esperado = esperado.subtract({ days: 7 })
  }

  let constanciaSemanas = 0

  for (let paso = 0; paso < 52; paso += 1) {
    const fila = porSemana.get(esperado.toString())

    if (!fila || fila.status !== 'completado') {
      break
    }

    constanciaSemanas += 1
    esperado = esperado.subtract({ days: 7 })
  }

  return { dominadas, meta: META_DOMINIO_RETO, constanciaSemanas }
}

async function reglaDeFila(
  baseDeDatos: BaseDeDatos,
  grammarRuleId: string | null,
): Promise<ReglaResumen | null> {
  if (!grammarRuleId) {
    return null
  }

  const [regla] = await baseDeDatos
    .select({
      id: grammarRules.id,
      slug: grammarRules.slug,
      name: grammarRules.name,
      formula: grammarRules.formula,
    })
    .from(grammarRules)
    .where(eq(grammarRules.id, grammarRuleId))
    .limit(1)

  return regla ?? null
}

async function filaDeLaSemana(
  baseDeDatos: BaseDeDatos,
  usuarioId: string,
  semana: string,
): Promise<FilaReto | null> {
  const fila = await baseDeDatos.query.weeklyChallenges.findFirst({
    where: (campos, operadores) =>
      operadores.and(
        operadores.eq(campos.userId, usuarioId),
        operadores.eq(campos.weekStart, semana),
      ),
  })

  return fila ?? null
}

export async function obtenerOCrearReto(usuarioId: string): Promise<Reto | null> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [preferencias, nivel] = await Promise.all([
    obtenerUsuarioXp(usuarioId),
    obtenerNivelAlcanzado(usuarioId),
  ])
  const semana = semanaActualEnZona(preferencias.recordatorioZona)
  const formato = formatoRetoPorNivel(nivel)
  const existente = await filaDeLaSemana(baseDeDatos, usuarioId, semana)

  if (existente) {
    const regla = await reglaDeFila(baseDeDatos, existente.grammarRuleId)
    const dominio = existente.grammarRuleId
      ? await calcularDominioReto(baseDeDatos, usuarioId, semana, existente.grammarRuleId)
      : dominioVacio()
    return mapearReto(existente, regla, formato, dominio)
  }

  const reglasAprendidas = await obtenerReglasAprendidas(baseDeDatos, usuarioId, nivel)

  if (reglasAprendidas.length === 0) {
    return null
  }

  const regla = elegirReglaDeLaSemana(semana, reglasAprendidas)

  await baseDeDatos
    .insert(weeklyChallenges)
    .values({
      userId: usuarioId,
      grammarRuleId: regla.id,
      weekStart: semana,
      status: 'pendiente',
      sentences: [],
    })
    .onConflictDoNothing()

  const fila = await filaDeLaSemana(baseDeDatos, usuarioId, semana)

  if (!fila) {
    throw new Error('No se pudo crear el reto de la semana')
  }

  return mapearReto(
    fila,
    await reglaDeFila(baseDeDatos, fila.grammarRuleId),
    formato,
    await calcularDominioReto(baseDeDatos, usuarioId, semana, regla.id),
  )
}

export interface ResultadoEnvioReto {
  reto: Reto
  metadata: MetadataProveedorIa | null
  resumen: {
    xpGanado: number
    xpTotal: number
    nivel: number
    racha: number
    congeladaUsada: boolean
    tarjetasActualizadas: number
    logros: { slug: string; nombre: string; descripcion: string | null }[]
  } | null
}

export async function enviarReto(
  usuarioId: string,
  oraciones: string[],
): Promise<ResultadoEnvioReto> {
  const baseDeDatos = obtenerBaseDeDatos()
  const preferencias = await obtenerUsuarioXp(usuarioId)
  const semana = semanaActualEnZona(preferencias.recordatorioZona)
  const fila = await filaDeLaSemana(baseDeDatos, usuarioId, semana)

  if (!fila) {
    throw new Error('El reto de esta semana no existe')
  }

  const regla = await reglaDeFila(baseDeDatos, fila.grammarRuleId)

  if (!regla) {
    throw new Error('La regla del reto ya no está disponible')
  }

  const nivel = await obtenerNivelAlcanzado(usuarioId)
  const formato = formatoRetoPorNivel(nivel)
  const consigna = consignaRetoPorFormato(formato)

  if (fila.status === 'completado') {
    return {
      reto: mapearReto(
        fila,
        regla,
        formato,
        await calcularDominioReto(baseDeDatos, usuarioId, semana, regla.id),
      ),
      metadata: null,
      resumen: null,
    }
  }

  const { valor, metadata } = await ejecutarCascada({
    endpoint: '/api/weekly-challenge',
    userId: usuarioId,
    entrada: { nivel, formato, regla: regla.name, oraciones },
    resumen: { regla: regla.name, formato, oraciones: oraciones.length },
    validar: (valorBruto) => esquemaResultadoRetoIa.parse(valorBruto),
    // El reto se espera en pantalla: sin razonamiento alto y con el margen
    // comun para no pasar de los 15 segundos.
    proveedores: ['nvidia', 'gemini', 'groq', 'ling'],
    timeoutMs: 15000,
    ejecutar: (modelo, signal) =>
      generarReto(
        modelo,
        {
          nivel,
          reglaNombre: regla.name,
          reglaFormula: regla.formula,
          formato,
          consigna,
          oraciones,
        },
        signal,
      ),
  })

  const oracionesGuardadas: OracionReto[] = oraciones.map((texto, posicion) => {
    const resultado = valor.oraciones.find((oracion) => oracion.indice === posicion + 1)

    return {
      texto,
      correcto: resultado?.correcto ?? false,
      puntaje: resultado?.puntaje ?? 0,
      feedback: resultado?.feedback ?? '',
    }
  })

  const practica = await baseDeDatos.transaction(async (tx) => {
    const [bloqueada] = await tx
      .select({ status: weeklyChallenges.status })
      .from(weeklyChallenges)
      .where(eq(weeklyChallenges.id, fila.id))
      .limit(1)
      .for('update')

    if (!bloqueada || bloqueada.status === 'completado') {
      return null
    }

    await tx
      .update(weeklyChallenges)
      .set({
        sentences: oracionesGuardadas,
        score: valor.puntaje,
        feedback: valor.resumen,
        status: 'completado',
      })
      .where(eq(weeklyChallenges.id, fila.id))

    const erroresTexto = construirFilasErrorTexto(oracionesGuardadas)

    // Las falladas alimentan la bandeja de texto libre de /repasos. La misma
    // frase reenviada suma veces y vuelve a pendiente en lugar de duplicarse.
    if (erroresTexto.length > 0) {
      await tx
        .insert(freeTextMistakes)
        .values(
          erroresTexto.map((error) => ({
            userId: usuarioId,
            texto: error.texto,
            grammarRuleId: regla.id,
            origen: 'reto' as const,
            estado: 'pendiente' as const,
            veces: error.veces,
          })),
        )
        .onConflictDoUpdate({
          target: [freeTextMistakes.userId, freeTextMistakes.texto],
          set: {
            veces: sql`${freeTextMistakes.veces} + excluded.veces`,
            estado: 'pendiente',
            grammarRuleId: regla.id,
            deletedAt: null,
            updatedAt: new Date(),
          },
        })
    }

    return otorgarPracticaEnTransaccion(tx, usuarioId, XP_POR_RETO, 'reto', {
      esReto: valor.puntaje >= PUNTAJE_MINIMO_MISION_RETO,
    })
  })

  if (!practica) {
    const filaActual = (await filaDeLaSemana(baseDeDatos, usuarioId, semana)) ?? fila
    return {
      reto: mapearReto(
        filaActual,
        regla,
        formato,
        await calcularDominioReto(baseDeDatos, usuarioId, semana, regla.id),
      ),
      metadata: null,
      resumen: null,
    }
  }

  return {
    reto: {
      semana,
      estado: 'completado',
      reglaNombre: regla.name,
      reglaSlug: regla.slug,
      reglaFormula: regla.formula,
      formato,
      consigna,
      oraciones: oracionesGuardadas,
      puntaje: valor.puntaje,
      resumen: valor.resumen,
      dominio: await calcularDominioReto(baseDeDatos, usuarioId, semana, regla.id),
    },
    metadata,
    resumen: {
      xpGanado: practica.xpGanado,
      xpTotal: practica.xpTotal,
      nivel: practica.nivel,
      racha: practica.racha,
      congeladaUsada: practica.congeladaUsada,
      tarjetasActualizadas: 0,
      logros: practica.logros,
    },
  }
}
