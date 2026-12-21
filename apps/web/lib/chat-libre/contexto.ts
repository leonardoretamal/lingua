import type { NivelCEFR, TemaPasadoLlamada } from '@lingua/types'
import {
  exercises,
  freeTextMistakes,
  grammarRules,
  userMistakes,
  userXp,
  vocabularyStrength,
} from '@lingua/db'
import { and, asc, desc, eq, isNull, ne } from 'drizzle-orm'

import { obtenerBaseDeDatos } from '../base-de-datos'
import { obtenerMapaNiveles, obtenerNivelAlcanzado, type NivelMapa } from '../panel'
import { normalizarZonaHorariaChat } from './fecha'
import type { ContextoChatLibrePrompt, ErrorPendienteChatLibre } from './prompts'
import { detectarDificultadesChat } from './sugerencias'

const MAX_ERRORES_POR_ORIGEN = 6
const MAX_TEMAS_PASADOS = 60
const MAX_TEMAS_POR_GRUPO = 6
const MAX_VOCABULARIO_DEBIL = 10

export interface ContextoChatLibre extends ContextoChatLibrePrompt {
  zonaHoraria: string
}

function leerTexto(valor: unknown): string | undefined {
  if (typeof valor !== 'string') {
    return undefined
  }

  const limpio = valor.replace(/\s+/g, ' ').trim()
  return limpio.length > 0 ? limpio : undefined
}

function primerCampo(
  payload: Record<string, unknown>,
  claves: readonly string[],
): string | undefined {
  for (const clave of claves) {
    const texto = leerTexto(payload[clave])

    if (texto) {
      return texto
    }
  }

  return undefined
}

function describirPayloadEjercicio(tipo: string, payload: Record<string, unknown>): string {
  if (tipo === 'test-mixto' && Array.isArray(payload.preguntas)) {
    const primera = payload.preguntas[0]

    if (typeof primera === 'object' && primera !== null && 'enunciado' in primera) {
      const enunciado = leerTexto(primera.enunciado)

      if (enunciado) {
        return `Pregunta de test: ${enunciado}`.slice(0, 160)
      }
    }
  }

  const texto = primerCampo(payload, [
    'espanol',
    'oracionConHueco',
    'contexto',
    'oracionConError',
    'consigna',
    'traduccion',
    'titulo',
    'reglaNombre',
    'coreano',
  ])

  if (texto) {
    return `${tipo}: ${texto}`.slice(0, 160)
  }

  return `Ejercicio de tipo ${tipo}`
}

function recolectarPasadoChat(
  niveles: NivelMapa[],
  nivelActual: NivelCEFR,
  ordenUnidadActual: number,
): TemaPasadoLlamada[] {
  const grupos: TemaPasadoLlamada[] = []
  const indiceActual = niveles.findIndex((nivel) => nivel.nivelCefr === nivelActual)

  for (let indice = 0; indice < niveles.length; indice += 1) {
    const nivel = niveles[indice]

    if (!nivel || nivel.esFuturo) {
      continue
    }

    const esAnterior = indiceActual === -1 ? true : indice < indiceActual

    for (const unidad of nivel.unidades) {
      if (!esAnterior && (indice !== indiceActual || unidad.orden >= ordenUnidadActual)) {
        continue
      }

      const vistos = unidad.lecciones
        .filter((leccion) => leccion.estado === 'completada')
        .map((leccion) => leccion.titulo)
        .slice(0, MAX_TEMAS_POR_GRUPO)

      if (vistos.length === 0) {
        continue
      }

      grupos.push({
        nivelCefr: nivel.nivelCefr,
        unidadTitulo: unidad.titulo,
        temas: vistos,
      })

      if (grupos.length >= MAX_TEMAS_PASADOS) {
        return grupos
      }
    }
  }

  return grupos
}

export async function obtenerContextoChatLibre(usuarioId: string): Promise<ContextoChatLibre> {
  const baseDeDatos = obtenerBaseDeDatos()

  const [mapa, filaXp, filasErrores, filasTexto, filasVocabulario] = await Promise.all([
    obtenerMapaNiveles(usuarioId),
    baseDeDatos
      .select({ reminderTimezone: userXp.reminderTimezone })
      .from(userXp)
      .where(eq(userXp.userId, usuarioId))
      .limit(1),
    baseDeDatos
      .select({
        estado: userMistakes.estado,
        ultimoDiagnostico: userMistakes.ultimoDiagnostico,
        tipo: exercises.tipo,
        payload: exercises.payload,
      })
      .from(userMistakes)
      .innerJoin(exercises, eq(userMistakes.exerciseId, exercises.id))
      .where(
        and(
          eq(userMistakes.userId, usuarioId),
          isNull(userMistakes.deletedAt),
          ne(userMistakes.estado, 'resuelto'),
        ),
      )
      .orderBy(desc(userMistakes.intentos), desc(userMistakes.updatedAt))
      .limit(MAX_ERRORES_POR_ORIGEN),
    baseDeDatos
      .select({
        texto: freeTextMistakes.texto,
        veces: freeTextMistakes.veces,
        reglaNombre: grammarRules.name,
      })
      .from(freeTextMistakes)
      .leftJoin(grammarRules, eq(freeTextMistakes.grammarRuleId, grammarRules.id))
      .where(
        and(
          eq(freeTextMistakes.userId, usuarioId),
          isNull(freeTextMistakes.deletedAt),
          eq(freeTextMistakes.estado, 'pendiente'),
        ),
      )
      .orderBy(desc(freeTextMistakes.veces), desc(freeTextMistakes.updatedAt))
      .limit(MAX_ERRORES_POR_ORIGEN),
    baseDeDatos
      .select({ word: vocabularyStrength.word })
      .from(vocabularyStrength)
      .where(and(eq(vocabularyStrength.userId, usuarioId), eq(vocabularyStrength.strength, 'WEAK')))
      .orderBy(desc(vocabularyStrength.fallos), asc(vocabularyStrength.lastPracticedAt))
      .limit(MAX_VOCABULARIO_DEBIL),
  ])

  let nivel =
    mapa.nivelActual ??
    mapa.niveles.find((candidato) => !candidato.esFuturo && candidato.estado !== 'bloqueado') ??
    null
  let nivelCefr: NivelCEFR = nivel?.nivelCefr ?? 'A0'

  if (!nivel) {
    nivelCefr = await obtenerNivelAlcanzado(usuarioId)
    nivel = mapa.niveles.find((candidato) => candidato.nivelCefr === nivelCefr) ?? null
  }

  const unidad =
    nivel?.unidades.find((candidata) =>
      candidata.lecciones.some((leccion) => leccion.estado === 'actual'),
    ) ??
    nivel?.unidades.find((candidata) =>
      candidata.lecciones.some((leccion) => leccion.estado !== 'completada'),
    ) ??
    nivel?.unidades[0] ??
    null

  const leccion =
    unidad?.lecciones.find((candidata) => candidata.estado === 'actual') ??
    unidad?.lecciones.find((candidata) => candidata.estado !== 'completada') ??
    unidad?.lecciones[0] ??
    null

  const vistas = unidad
    ? unidad.lecciones.filter((item) => item.estado === 'completada' || item.estado === 'actual')
    : []
  const baseTemas =
    vistas.length > 0 ? vistas : leccion ? [leccion] : unidad ? unidad.lecciones.slice(0, 1) : []
  const temas = baseTemas.slice(-8).map((item) => item.titulo)

  const temasPasados = unidad ? recolectarPasadoChat(mapa.niveles, nivelCefr, unidad.orden) : []

  const erroresPendientes: ErrorPendienteChatLibre[] = []

  for (const fila of filasErrores) {
    erroresPendientes.push({
      descripcion: describirPayloadEjercicio(fila.tipo, fila.payload ?? {}),
      origen: 'ejercicio',
    })
  }

  for (const fila of filasTexto) {
    const texto = fila.texto.replace(/\s+/g, ' ').trim()
    const descripcion = fila.reglaNombre ? `${texto} (${fila.reglaNombre})` : texto

    erroresPendientes.push({
      descripcion: descripcion.slice(0, 160),
      veces: fila.veces,
      origen: 'texto',
    })
  }

  const erroresUnicos = erroresPendientes.filter(
    (error, indice, lista) =>
      lista.findIndex((otro) => otro.descripcion === error.descripcion) === indice,
  )
  const vocabularioDebil = [
    ...new Set(filasVocabulario.map((fila) => fila.word.trim()).filter((word) => word.length > 0)),
  ]
  const unidadTitulo = unidad?.titulo ?? 'Sin unidad asignada'
  const leccionTitulo = leccion?.titulo ?? 'Primera lección'
  const cursoTitulo = nivel?.titulo ?? `Coreano ${nivelCefr}`
  const dificultades = detectarDificultadesChat({
    erroresPendientes: erroresUnicos,
    vocabularioDebil,
    unidadTitulo,
    leccionTitulo,
    temas,
    temasPasados,
  })

  return {
    nivelCefr,
    cursoTitulo,
    unidadTitulo,
    leccionTitulo,
    temas,
    temasPasados,
    erroresPendientes: erroresUnicos.slice(0, 10),
    vocabularioDebil,
    dificultades,
    zonaHoraria: normalizarZonaHorariaChat(filaXp[0]?.reminderTimezone),
  }
}
