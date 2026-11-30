import { freeTextMistakes, grammarRules } from '@lingua/db'
import { and, asc, desc, eq, isNull } from 'drizzle-orm'

import { obtenerBaseDeDatos } from './base-de-datos'

export {
  construirFilasErrorTexto,
  normalizarTextoError,
  type FilaErrorTexto,
} from './errores-texto-normalizacion'

export interface ErrorTextoPendiente {
  id: string
  texto: string
  veces: number
  reglaNombre: string | null
  reglaSlug: string | null
}

export async function obtenerErroresTextoPendientes(
  usuarioId: string,
  limite = 20,
): Promise<ErrorTextoPendiente[]> {
  const baseDeDatos = obtenerBaseDeDatos()

  const filas = await baseDeDatos
    .select({
      id: freeTextMistakes.id,
      texto: freeTextMistakes.texto,
      veces: freeTextMistakes.veces,
      reglaNombre: grammarRules.name,
      reglaSlug: grammarRules.slug,
    })
    .from(freeTextMistakes)
    .leftJoin(
      grammarRules,
      and(eq(freeTextMistakes.grammarRuleId, grammarRules.id), isNull(grammarRules.deletedAt)),
    )
    .where(
      and(
        eq(freeTextMistakes.userId, usuarioId),
        eq(freeTextMistakes.estado, 'pendiente'),
        isNull(freeTextMistakes.deletedAt),
      ),
    )
    // El que mas se repite primero: es el que mas conviene practicar.
    .orderBy(desc(freeTextMistakes.veces), asc(freeTextMistakes.createdAt))
    .limit(limite)

  return filas
}

export async function marcarErrorTextoResuelto(
  usuarioId: string,
  errorId: string,
): Promise<boolean> {
  const baseDeDatos = obtenerBaseDeDatos()
  const filas = await baseDeDatos
    .update(freeTextMistakes)
    .set({ estado: 'resuelto' })
    .where(
      and(
        eq(freeTextMistakes.id, errorId),
        eq(freeTextMistakes.userId, usuarioId),
        isNull(freeTextMistakes.deletedAt),
      ),
    )
    .returning({ id: freeTextMistakes.id })

  return filas.length > 0
}
