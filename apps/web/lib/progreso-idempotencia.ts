import { progresoIdempotencia } from '@lingua/db'
import { and, eq, lt, sql } from 'drizzle-orm'
import { z } from 'zod'

import { obtenerBaseDeDatos } from './base-de-datos'

export const esquemaClaveIdempotencia = z.uuid()

export type RespuestaIdempotencia = {
  estado: number | 'en-proceso'
  cuerpo?: unknown
}

export type ReclamoIdempotencia =
  | { estado: 'reclamada'; id: string }
  | { estado: 'existente'; respuesta: RespuestaIdempotencia }
  | { estado: 'en-proceso' }
  | { estado: 'ajena' }

const MINUTOS_PARA_RETOMAR = 5

export function leerClaveIdempotencia(cuerpo: unknown): string | null {
  if (!cuerpo || typeof cuerpo !== 'object' || !('claveIdempotencia' in cuerpo)) {
    return null
  }

  const resultado = esquemaClaveIdempotencia.safeParse(
    (cuerpo as { claveIdempotencia?: unknown }).claveIdempotencia,
  )

  return resultado.success ? resultado.data : null
}

// Una clave pertenece a la persona que la genero. Si otro usuario intenta
// reenviarla (por ejemplo, una cola offline de un navegador compartido), se
// rechaza en lugar de aplicar su progreso a la sesion equivocada.
async function resolverExistente(
  fila: typeof progresoIdempotencia.$inferSelect,
  usuarioId: string,
): Promise<ReclamoIdempotencia> {
  if (fila.userId !== usuarioId) {
    return { estado: 'ajena' }
  }

  if (fila.respuesta.estado !== 'en-proceso') {
    return { estado: 'existente', respuesta: fila.respuesta }
  }

  // Un proceso que murio a mitad deja la clave reservada. Pasados unos
  // minutos se permite retomarla, sin pisar un resultado ya completado.
  const baseDeDatos = obtenerBaseDeDatos()
  const limite = new Date(Date.now() - MINUTOS_PARA_RETOMAR * 60 * 1000)
  const [retomada] = await baseDeDatos
    .update(progresoIdempotencia)
    .set({ respuesta: { estado: 'en-proceso' }, updatedAt: new Date() })
    .where(and(eq(progresoIdempotencia.id, fila.id), lt(progresoIdempotencia.updatedAt, limite)))
    .returning({ id: progresoIdempotencia.id })

  return retomada ? { estado: 'reclamada', id: retomada.id } : { estado: 'en-proceso' }
}

// Reserva la clave antes de procesar. La clave es unica en toda la tabla, asi
// que dos envios simultaneos (o de personas distintas) no duplican el trabajo.
export async function reclamarClave(
  usuarioId: string,
  clave: string,
): Promise<ReclamoIdempotencia> {
  const baseDeDatos = obtenerBaseDeDatos()
  const existente = await baseDeDatos.query.progresoIdempotencia.findFirst({
    where: (campos, operadores) => operadores.eq(campos.clave, clave),
  })

  if (existente) {
    return resolverExistente(existente, usuarioId)
  }

  const [insertada] = await baseDeDatos
    .insert(progresoIdempotencia)
    .values({
      userId: usuarioId,
      clave,
      respuesta: { estado: 'en-proceso' },
    })
    .onConflictDoNothing({ target: progresoIdempotencia.clave })
    .returning({ id: progresoIdempotencia.id })

  if (insertada) {
    return { estado: 'reclamada', id: insertada.id }
  }

  // Otra solicitud gano la carrera de insercion.
  const fila = await baseDeDatos.query.progresoIdempotencia.findFirst({
    where: (campos, operadores) =>
      operadores.and(operadores.eq(campos.userId, usuarioId), operadores.eq(campos.clave, clave)),
  })

  return fila ? resolverExistente(fila, usuarioId) : { estado: 'en-proceso' }
}

export async function guardarRespuestaClave(
  id: string,
  estado: number,
  cuerpo: unknown,
): Promise<void> {
  const baseDeDatos = obtenerBaseDeDatos()

  await baseDeDatos
    .update(progresoIdempotencia)
    .set({ respuesta: { estado, cuerpo }, updatedAt: new Date() })
    .where(eq(progresoIdempotencia.id, id))
}

export async function liberarClave(id: string): Promise<void> {
  const baseDeDatos = obtenerBaseDeDatos()

  await baseDeDatos
    .delete(progresoIdempotencia)
    .where(
      and(
        eq(progresoIdempotencia.id, id),
        sql`${progresoIdempotencia.respuesta}->>'estado' = 'en-proceso'`,
      ),
    )
}
