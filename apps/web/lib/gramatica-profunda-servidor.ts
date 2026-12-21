import { and, eq, isNull, sql } from 'drizzle-orm'

import { NIVELES_CEFR, XP_PRACTICA_PROFUNDA } from '@lingua/config'
import { deepGrammarPractices, esquemaReglaGramatical, grammarRules, userXp } from '@lingua/db'
import type { NivelCEFR, ReglaGramatical } from '@lingua/types'

import { obtenerBaseDeDatos } from './base-de-datos'
import { isFeatureEnabled } from './feature-flags'
import {
  PUNTAJE_MINIMO_PARA_XP,
  construirPreguntasProfundas,
  puntuarPreguntasProfundas,
  respuestasExactas,
  type RespuestaProfunda,
} from './gramatica-profunda-preguntas'
import type { RespuestaPracticaProfunda } from './gramatica-profunda-esquemas'
import { obtenerNivelAlcanzado, obtenerUsuarioXp } from './panel'
import { otorgarPracticaEnTransaccion } from './progreso'

export const BANDERA_GRAMATICA_PROFUNDA = 'gramatica-profunda'

export interface EstadoGramaticaProfunda {
  habilitada: boolean
  preferencia: boolean
  activo: boolean
}

export interface ReglaProfundizable {
  id: string
  slug: string
  nivelCefr: NivelCEFR
  nombre: string
  formula: string
  regla: ReglaGramatical
}

export type ResultadoPracticaProfunda =
  | { estado: 'no-existe' }
  | { estado: 'bloqueada' }
  | { estado: 'no-disponible' }
  | { estado: 'respuestas-invalidas' }
  | { estado: 'ok'; respuesta: RespuestaPracticaProfunda }

export async function obtenerEstadoGramaticaProfunda(
  usuarioId: string,
): Promise<EstadoGramaticaProfunda> {
  const [habilitada, preferencias] = await Promise.all([
    isFeatureEnabled(BANDERA_GRAMATICA_PROFUNDA),
    obtenerUsuarioXp(usuarioId),
  ])

  return {
    habilitada,
    preferencia: preferencias.modoGramaticaProfunda,
    activo: habilitada && preferencias.modoGramaticaProfunda,
  }
}

export function reglaDesbloqueadaPorNivel(
  nivelRegla: NivelCEFR,
  nivelAlcanzado: NivelCEFR,
): boolean {
  return NIVELES_CEFR.indexOf(nivelRegla) <= NIVELES_CEFR.indexOf(nivelAlcanzado)
}

export async function obtenerReglaParaProfundizar(
  slug: string,
): Promise<ReglaProfundizable | null> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .select({
      id: grammarRules.id,
      slug: grammarRules.slug,
      nivelCefr: grammarRules.cefrLevel,
      nombre: grammarRules.name,
      formula: grammarRules.formula,
      ejemplos: grammarRules.examples,
      excepciones: grammarRules.exceptions,
      comparacionEs: grammarRules.comparisonEs,
      comparacionEn: grammarRules.comparisonEn,
      comparacionZh: grammarRules.comparisonZh,
      ejemplosAvanzados: grammarRules.advancedExamples,
      etimologia: grammarRules.etymology,
    })
    .from(grammarRules)
    .where(and(eq(grammarRules.slug, slug), isNull(grammarRules.deletedAt)))
    .limit(1)

  if (!fila) {
    return null
  }

  const reglaParseada = esquemaReglaGramatical.safeParse({
    nombre: fila.nombre,
    formula: fila.formula,
    ejemplos: fila.ejemplos,
    excepciones: fila.excepciones,
    comparacionEs: fila.comparacionEs ?? undefined,
    comparacionEn: fila.comparacionEn ?? undefined,
    comparacionZh: fila.comparacionZh ?? undefined,
    ejemplosAvanzados: fila.ejemplosAvanzados ?? undefined,
    etimologia: fila.etimologia ?? undefined,
  })

  if (!reglaParseada.success) {
    return null
  }

  return {
    id: fila.id,
    slug: fila.slug,
    nivelCefr: fila.nivelCefr,
    nombre: fila.nombre,
    formula: fila.formula,
    regla: reglaParseada.data,
  }
}

export async function registrarPracticaProfunda(
  usuarioId: string,
  slug: string,
  respuestas: RespuestaProfunda[],
): Promise<ResultadoPracticaProfunda> {
  const estado = await obtenerEstadoGramaticaProfunda(usuarioId)

  if (!estado.activo) {
    return { estado: 'no-disponible' }
  }

  const [regla, nivelAlcanzado] = await Promise.all([
    obtenerReglaParaProfundizar(slug),
    obtenerNivelAlcanzado(usuarioId),
  ])

  if (!regla) {
    return { estado: 'no-existe' }
  }

  if (!reglaDesbloqueadaPorNivel(regla.nivelCefr, nivelAlcanzado)) {
    return { estado: 'bloqueada' }
  }

  const preguntas = construirPreguntasProfundas(regla.regla)

  if (preguntas.length === 0) {
    return { estado: 'no-disponible' }
  }

  if (!respuestasExactas(preguntas, respuestas)) {
    return { estado: 'respuestas-invalidas' }
  }

  const puntuacion = puntuarPreguntasProfundas(preguntas, respuestas)
  const baseDeDatos = obtenerBaseDeDatos()

  const respuesta = await baseDeDatos.transaction(async (tx) => {
    const [filaPractica] = await tx
      .insert(deepGrammarPractices)
      .values({
        userId: usuarioId,
        grammarRuleId: regla.id,
        mejorPuntaje: puntuacion.puntaje,
        intentos: 1,
        xpOtorgado: 0,
      })
      .onConflictDoUpdate({
        target: [deepGrammarPractices.userId, deepGrammarPractices.grammarRuleId],
        set: {
          intentos: sql`${deepGrammarPractices.intentos} + 1`,
          mejorPuntaje: sql`greatest(${deepGrammarPractices.mejorPuntaje}, ${puntuacion.puntaje})`,
          updatedAt: new Date(),
        },
      })
      .returning({
        xpOtorgado: deepGrammarPractices.xpOtorgado,
        mejorPuntaje: deepGrammarPractices.mejorPuntaje,
      })

    const yaOtorgadoAntes = (filaPractica?.xpOtorgado ?? 0) > 0
    let xpOtorgadoAhora = false

    if (puntuacion.puntaje >= PUNTAJE_MINIMO_PARA_XP && !yaOtorgadoAntes) {
      const actualizadas = await tx
        .update(deepGrammarPractices)
        .set({ xpOtorgado: XP_PRACTICA_PROFUNDA, updatedAt: new Date() })
        .where(
          and(
            eq(deepGrammarPractices.userId, usuarioId),
            eq(deepGrammarPractices.grammarRuleId, regla.id),
            eq(deepGrammarPractices.xpOtorgado, 0),
          ),
        )
        .returning({ id: deepGrammarPractices.id })

      xpOtorgadoAhora = actualizadas.length > 0
    }

    if (xpOtorgadoAhora) {
      const resumen = await otorgarPracticaEnTransaccion(tx, usuarioId, XP_PRACTICA_PROFUNDA)

      return {
        puntaje: puntuacion.puntaje,
        correctas: puntuacion.correctas,
        total: puntuacion.total,
        xpGanado: resumen.xpGanado,
        xpTotal: resumen.xpTotal,
        nivel: resumen.nivel,
        racha: resumen.racha,
        logros: resumen.logros,
        xpYaOtorgado: false,
        detalle: puntuacion.detalle,
      }
    }

    const [filaXp] = await tx
      .select({
        totalXp: userXp.totalXp,
        nivel: userXp.level,
        racha: userXp.streak,
      })
      .from(userXp)
      .where(eq(userXp.userId, usuarioId))
      .limit(1)

    return {
      puntaje: puntuacion.puntaje,
      correctas: puntuacion.correctas,
      total: puntuacion.total,
      xpGanado: 0,
      xpTotal: filaXp?.totalXp ?? 0,
      nivel: filaXp?.nivel ?? 1,
      racha: filaXp?.racha ?? 0,
      logros: [],
      xpYaOtorgado: yaOtorgadoAntes || puntuacion.puntaje >= PUNTAJE_MINIMO_PARA_XP,
      detalle: puntuacion.detalle,
    }
  })

  return { estado: 'ok', respuesta }
}
