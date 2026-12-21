import { chatDailyUsage, userXp } from '@lingua/db'
import { and, eq, lt, sql } from 'drizzle-orm'

import { obtenerBaseDeDatos } from '../base-de-datos'
import { registrar } from '../registro'
import type { UsoIa } from '../ia/cascada'
import { construirCuotaChatLibre, LIMITE_MENSAJES_CHAT_LIBRE } from './cuota-pura'
import { calcularDiaYReinicioChat, normalizarZonaHorariaChat } from './fecha'
import type { CuotaChatLibre } from './esquemas'

export async function obtenerZonaHorariaChat(usuarioId: string): Promise<string> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .select({ reminderTimezone: userXp.reminderTimezone })
    .from(userXp)
    .where(eq(userXp.userId, usuarioId))
    .limit(1)

  return normalizarZonaHorariaChat(fila?.reminderTimezone)
}

export async function obtenerCuotaChatLibre(usuarioId: string): Promise<CuotaChatLibre> {
  const baseDeDatos = obtenerBaseDeDatos()
  const zonaHoraria = await obtenerZonaHorariaChat(usuarioId)
  const dia = calcularDiaYReinicioChat(zonaHoraria)
  const [fila] = await baseDeDatos
    .select({ peticiones: chatDailyUsage.peticiones })
    .from(chatDailyUsage)
    .where(and(eq(chatDailyUsage.userId, usuarioId), eq(chatDailyUsage.fecha, dia.fecha)))
    .limit(1)

  return construirCuotaChatLibre({
    usados: fila?.peticiones ?? 0,
    limite: LIMITE_MENSAJES_CHAT_LIBRE,
    fecha: dia.fecha,
    zonaHoraria: dia.zonaHoraria,
    reinicioEn: dia.reinicioEn,
  })
}

export type ResultadoReservaChat =
  | { ok: true; fecha: string; cuota: CuotaChatLibre }
  | { ok: false; fecha: string; cuota: CuotaChatLibre }

export async function reservarMensajeChat(usuarioId: string): Promise<ResultadoReservaChat> {
  const baseDeDatos = obtenerBaseDeDatos()
  const zonaHoraria = await obtenerZonaHorariaChat(usuarioId)
  const dia = calcularDiaYReinicioChat(zonaHoraria)
  const limite = LIMITE_MENSAJES_CHAT_LIBRE

  const [fila] = await baseDeDatos
    .insert(chatDailyUsage)
    .values({ userId: usuarioId, fecha: dia.fecha, peticiones: 1 })
    .onConflictDoUpdate({
      target: [chatDailyUsage.userId, chatDailyUsage.fecha],
      set: {
        peticiones: sql`${chatDailyUsage.peticiones} + 1`,
        updatedAt: new Date(),
      },
      setWhere: lt(chatDailyUsage.peticiones, limite),
    })
    .returning({ peticiones: chatDailyUsage.peticiones })

  if (!fila) {
    const cuota = await obtenerCuotaChatLibre(usuarioId)

    return { ok: false, fecha: dia.fecha, cuota }
  }

  return {
    ok: true,
    fecha: dia.fecha,
    cuota: construirCuotaChatLibre({
      usados: fila.peticiones,
      limite,
      fecha: dia.fecha,
      zonaHoraria: dia.zonaHoraria,
      reinicioEn: dia.reinicioEn,
    }),
  }
}

export async function devolverReservaChat(usuarioId: string, fecha: string): Promise<void> {
  const baseDeDatos = obtenerBaseDeDatos()

  await baseDeDatos
    .update(chatDailyUsage)
    .set({
      peticiones: sql`greatest(${chatDailyUsage.peticiones} - 1, 0)`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(chatDailyUsage.userId, usuarioId),
        eq(chatDailyUsage.fecha, fecha),
        sql`${chatDailyUsage.peticiones} > 0`,
      ),
    )
}

export async function registrarTokensChat(
  usuarioId: string,
  fecha: string,
  uso: UsoIa | undefined,
): Promise<void> {
  if (!uso || (uso.tokensEntrada === 0 && uso.tokensSalida === 0)) {
    return
  }

  const baseDeDatos = obtenerBaseDeDatos()

  try {
    await baseDeDatos
      .update(chatDailyUsage)
      .set({
        tokensEntrada: sql`${chatDailyUsage.tokensEntrada} + ${uso.tokensEntrada}`,
        tokensSalida: sql`${chatDailyUsage.tokensSalida} + ${uso.tokensSalida}`,
        updatedAt: new Date(),
      })
      .where(and(eq(chatDailyUsage.userId, usuarioId), eq(chatDailyUsage.fecha, fecha)))
  } catch (excepcion) {
    registrar('error', {
      evento: 'error_registrar_tokens_chat',
      datos: {
        mensaje: excepcion instanceof Error ? excepcion.message : 'error desconocido',
      },
    })
  }
}
