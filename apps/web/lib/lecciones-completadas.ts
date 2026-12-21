import { and, count, desc, eq, isNull } from 'drizzle-orm'

import { lessons, units, userProgress } from '@lingua/db'
import type { NivelCEFR } from '@lingua/types'

import { obtenerBaseDeDatos } from './base-de-datos'

export const LECCIONES_COMPLETADAS_POR_PAGINA = 20

export interface LeccionCompletadaResumen {
  id: string
  slug: string
  titulo: string
  nivelCefr: NivelCEFR
  unidadTitulo: string
  tipo: string
  puntaje: number
  actualizadoEn: Date
}

export interface LeccionesCompletadasPagina {
  lecciones: LeccionCompletadaResumen[]
  total: number
}

export async function obtenerLeccionesCompletadas(
  usuarioId: string,
  opciones?: { limite?: number; desplazamiento?: number },
): Promise<LeccionesCompletadasPagina> {
  const baseDeDatos = obtenerBaseDeDatos()
  const limiteSolicitado = Math.trunc(opciones?.limite ?? LECCIONES_COMPLETADAS_POR_PAGINA)
  const limite =
    Number.isSafeInteger(limiteSolicitado) && limiteSolicitado > 0
      ? Math.min(100, limiteSolicitado)
      : LECCIONES_COMPLETADAS_POR_PAGINA
  const desplazamientoSolicitado = Math.trunc(opciones?.desplazamiento ?? 0)
  const desplazamiento =
    Number.isSafeInteger(desplazamientoSolicitado) && desplazamientoSolicitado > 0
      ? Math.min(desplazamientoSolicitado, 2_000_000)
      : 0
  const filtro = and(
    eq(userProgress.userId, usuarioId),
    eq(userProgress.completed, true),
    isNull(lessons.deletedAt),
  )

  const [filas, filaTotal] = await Promise.all([
    baseDeDatos
      .select({
        id: lessons.id,
        slug: lessons.slug,
        titulo: lessons.titulo,
        nivelCefr: lessons.cefrLevel,
        unidadTitulo: units.titulo,
        tipo: lessons.tipo,
        puntaje: userProgress.score,
        actualizadoEn: userProgress.updatedAt,
      })
      .from(userProgress)
      .innerJoin(lessons, eq(userProgress.lessonId, lessons.id))
      .innerJoin(units, eq(lessons.unitId, units.id))
      .where(filtro)
      .orderBy(desc(userProgress.updatedAt))
      .limit(limite)
      .offset(desplazamiento),
    baseDeDatos
      .select({ total: count() })
      .from(userProgress)
      .innerJoin(lessons, eq(userProgress.lessonId, lessons.id))
      .where(filtro),
  ])

  return {
    lecciones: filas,
    total: filaTotal[0]?.total ?? 0,
  }
}
