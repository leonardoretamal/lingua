import { NIVELES_CEFR, XP_POR_RETO } from '@lingua/config'
import {
  grammarRules,
  lessonGrammar,
  lessons,
  userProgress,
  weeklyChallenges,
  type BaseDeDatos,
} from '@lingua/db'
import type { MetadataProveedorIa, NivelCEFR } from '@lingua/types'
import { and, asc, eq, isNull } from 'drizzle-orm'
import { Temporal } from 'temporal-polyfill'

import { obtenerBaseDeDatos } from './base-de-datos'
import { ejecutarCascada } from './ia/cascada'
import { esquemaResultadoRetoIa } from './ia/esquemas'
import { generarReto } from './ia/generar'
import { obtenerNivelAlcanzado } from './panel'
import { otorgarPracticaEnTransaccion } from './progreso'
import { consignaRetoPorFormato, formatoRetoPorNivel, type FormatoReto } from './reto-normalizacion'
import type { OracionReto, Reto } from './reto-esquemas'

const ORIGEN_SEMANAS = '2025-01-06'

function semanaActualUtc(): string {
  const hoy = Temporal.Now.instant().toZonedDateTimeISO('UTC').toPlainDate()
  const lunes = hoy.subtract({ days: hoy.dayOfWeek - 1 })
  return lunes.toString()
}

interface ReglaResumen {
  id: string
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
      unicas.set(fila.id, { id: fila.id, name: fila.name, formula: fila.formula })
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

function mapearReto(fila: FilaReto, regla: ReglaResumen | null, formato: FormatoReto): Reto {
  const oraciones = Array.isArray(fila.sentences) ? (fila.sentences as OracionReto[]) : []

  return {
    semana: fila.weekStart,
    estado: fila.status === 'completado' ? 'completado' : 'pendiente',
    reglaNombre: regla?.name ?? 'Regla de la semana',
    reglaFormula: regla?.formula ?? '',
    formato,
    consigna: consignaRetoPorFormato(formato),
    oraciones,
    puntaje: fila.score,
    resumen: fila.feedback,
  }
}

async function reglaDeFila(
  baseDeDatos: BaseDeDatos,
  grammarRuleId: string | null,
): Promise<ReglaResumen | null> {
  if (!grammarRuleId) {
    return null
  }

  const [regla] = await baseDeDatos
    .select({ id: grammarRules.id, name: grammarRules.name, formula: grammarRules.formula })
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
  const semana = semanaActualUtc()
  const nivel = await obtenerNivelAlcanzado(usuarioId)
  const formato = formatoRetoPorNivel(nivel)
  const existente = await filaDeLaSemana(baseDeDatos, usuarioId, semana)

  if (existente) {
    const regla = await reglaDeFila(baseDeDatos, existente.grammarRuleId)
    return mapearReto(existente, regla, formato)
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

  return mapearReto(fila, await reglaDeFila(baseDeDatos, fila.grammarRuleId), formato)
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
  const semana = semanaActualUtc()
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
    return { reto: mapearReto(fila, regla, formato), metadata: null, resumen: null }
  }

  const { valor, metadata } = await ejecutarCascada({
    endpoint: '/api/weekly-challenge',
    userId: usuarioId,
    entrada: { nivel, formato, regla: regla.name, oraciones },
    resumen: { regla: regla.name, formato, oraciones: oraciones.length },
    validar: (valorBruto) => esquemaResultadoRetoIa.parse(valorBruto),
    // Este endpoint usa salida JSON libre con normalizador, asi que NVIDIA
    // queda fuera y se da mas margen a los proveedores que responden bien.
    proveedores: ['gemini', 'groq', 'ling'],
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

  return baseDeDatos.transaction(async (tx) => {
    await tx
      .update(weeklyChallenges)
      .set({
        sentences: oracionesGuardadas,
        score: valor.puntaje,
        feedback: valor.resumen,
        status: 'completado',
      })
      .where(eq(weeklyChallenges.id, fila.id))

    const practica = await otorgarPracticaEnTransaccion(tx, usuarioId, XP_POR_RETO)

    return {
      reto: {
        semana,
        estado: 'completado',
        reglaNombre: regla.name,
        reglaFormula: regla.formula,
        formato,
        consigna,
        oraciones: oracionesGuardadas,
        puntaje: valor.puntaje,
        resumen: valor.resumen,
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
  })
}
