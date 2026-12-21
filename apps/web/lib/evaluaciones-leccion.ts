import { lessonEvaluations, type BaseDeDatos } from '@lingua/db'
import { and, eq, gt, isNull } from 'drizzle-orm'

import { obtenerBaseDeDatos } from './base-de-datos'

export type ModoEvaluacionLeccion = 'chat' | 'llamada'
type Transaccion = Parameters<Parameters<BaseDeDatos['transaction']>[0]>[0]

// Margen para que el cliente alcance a guardar el cierre aunque haya reintentos
// o la red tarde; cada evaluacion se consume una sola vez.
export const VIGENCIA_EVALUACION_MS = 24 * 60 * 60 * 1000

export async function registrarEvaluacionLeccion(
  usuarioId: string,
  lessonSlug: string,
  modo: ModoEvaluacionLeccion,
  puntaje: number,
): Promise<string> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .insert(lessonEvaluations)
    .values({
      userId: usuarioId,
      lessonSlug,
      modo,
      puntaje,
      expiresAt: new Date(Date.now() + VIGENCIA_EVALUACION_MS),
    })
    .returning({ id: lessonEvaluations.id })

  if (!fila) {
    throw new Error('No se pudo registrar la evaluación de la lección')
  }

  return fila.id
}

export async function consumirEvaluacionLeccion(
  tx: Transaccion,
  entrada: {
    usuarioId: string
    evaluacionId: string
    lessonSlug: string
    modo: ModoEvaluacionLeccion
  },
): Promise<number | null> {
  const [fila] = await tx
    .update(lessonEvaluations)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(lessonEvaluations.id, entrada.evaluacionId),
        eq(lessonEvaluations.userId, entrada.usuarioId),
        eq(lessonEvaluations.lessonSlug, entrada.lessonSlug),
        eq(lessonEvaluations.modo, entrada.modo),
        isNull(lessonEvaluations.usedAt),
        gt(lessonEvaluations.expiresAt, new Date()),
      ),
    )
    .returning({ puntaje: lessonEvaluations.puntaje })

  return fila?.puntaje ?? null
}
