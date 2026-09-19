import { and, count, eq } from 'drizzle-orm'
import { Temporal } from 'temporal-polyfill'
import * as webpush from 'web-push'

import { pushSubscriptions, userXp, users } from '@lingua/db'
import type { BaseDeDatos } from '@lingua/db'

import { obtenerBaseDeDatos } from './base-de-datos'
import type { SolicitudPreferenciasRecordatorio, SuscripcionPush } from './push-esquemas'

export interface ResultadoEnvioRecordatorios {
  usuarios: number
  enviados: number
  eliminados: number
}

export function pushDisponible(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)
}

let configurado = false

function configurarWebPush(): void {
  if (configurado) {
    return
  }

  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privada = process.env.VAPID_PRIVATE_KEY

  if (!publica || !privada) {
    throw new Error('La configuración de notificaciones no está completa')
  }

  const urlBase = process.env.BETTER_AUTH_URL
  const asunto =
    urlBase && urlBase.startsWith('https:') ? urlBase : 'https://lingua-learn-lang.vercel.app'
  webpush.setVapidDetails(asunto, publica, privada)
  configurado = true
}

export async function guardarSuscripcion(
  usuarioId: string,
  suscripcion: SuscripcionPush,
  userAgent: string | null,
): Promise<void> {
  const baseDeDatos = obtenerBaseDeDatos()
  const expira = suscripcion.expirationTime ? new Date(suscripcion.expirationTime) : null

  await baseDeDatos
    .insert(pushSubscriptions)
    .values({
      userId: usuarioId,
      endpoint: suscripcion.endpoint,
      p256dh: suscripcion.keys.p256dh,
      auth: suscripcion.keys.auth,
      expirationTime: expira,
      userAgent,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        userId: usuarioId,
        p256dh: suscripcion.keys.p256dh,
        auth: suscripcion.keys.auth,
        expirationTime: expira,
        userAgent,
        updatedAt: new Date(),
      },
    })
}

export async function contarSuscripciones(usuarioId: string): Promise<number> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .select({ total: count() })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, usuarioId))

  return fila?.total ?? 0
}

export async function eliminarSuscripcion(
  usuarioId: string,
  endpoint: string,
): Promise<{ restantes: number }> {
  const baseDeDatos = obtenerBaseDeDatos()

  await baseDeDatos
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, usuarioId), eq(pushSubscriptions.endpoint, endpoint)))

  const [filaConteo] = await baseDeDatos
    .select({ total: count() })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, usuarioId))
  const restantes = filaConteo?.total ?? 0

  if (restantes === 0) {
    await baseDeDatos
      .update(userXp)
      .set({ reminderEnabled: false })
      .where(eq(userXp.userId, usuarioId))
  }

  return { restantes }
}

export async function actualizarPreferenciasRecordatorio(
  usuarioId: string,
  preferencias: SolicitudPreferenciasRecordatorio,
): Promise<SolicitudPreferenciasRecordatorio> {
  const baseDeDatos = obtenerBaseDeDatos()
  const fila = await baseDeDatos.query.userXp.findFirst({
    where: (campos, operadores) => operadores.eq(campos.userId, usuarioId),
  })

  const valores = {
    reminderEnabled: preferencias.habilitado,
    reminderHour: preferencias.hora,
    reminderTimezone: preferencias.zonaHoraria,
  }

  if (fila) {
    await baseDeDatos.update(userXp).set(valores).where(eq(userXp.id, fila.id))
  } else {
    await baseDeDatos.insert(userXp).values({ userId: usuarioId, ...valores })
  }

  return preferencias
}

function esErrorPushInvalido(excepcion: unknown): boolean {
  if (typeof excepcion !== 'object' || excepcion === null || !('statusCode' in excepcion)) {
    return false
  }

  const codigo = (excepcion as { statusCode?: unknown }).statusCode
  return codigo === 404 || codigo === 410
}

interface FilaRecordatorio {
  userId: string
  endpoint: string
  p256dh: string
  auth: string
  hora: number
  zona: string
  ultimo: Date | null
  nombre: string
}

async function usuariosConRecordatorioPendiente(
  baseDeDatos: BaseDeDatos,
  ahora: Temporal.Instant,
): Promise<Map<string, FilaRecordatorio[]>> {
  const filas = await baseDeDatos
    .select({
      userId: pushSubscriptions.userId,
      endpoint: pushSubscriptions.endpoint,
      p256dh: pushSubscriptions.p256dh,
      auth: pushSubscriptions.auth,
      hora: userXp.reminderHour,
      zona: userXp.reminderTimezone,
      ultimo: userXp.lastReminderSentAt,
      nombre: users.name,
    })
    .from(pushSubscriptions)
    .innerJoin(userXp, eq(userXp.userId, pushSubscriptions.userId))
    .innerJoin(users, eq(users.id, pushSubscriptions.userId))
    .where(eq(userXp.reminderEnabled, true))

  const porUsuario = new Map<string, FilaRecordatorio[]>()

  for (const fila of filas) {
    let local: Temporal.ZonedDateTime

    try {
      local = ahora.toZonedDateTimeISO(fila.zona)
    } catch {
      continue
    }

    if (local.hour !== fila.hora) {
      continue
    }

    if (fila.ultimo) {
      const ultimoLocal = Temporal.Instant.fromEpochMilliseconds(
        fila.ultimo.getTime(),
      ).toZonedDateTimeISO(fila.zona)

      if (ultimoLocal.toPlainDate().equals(local.toPlainDate())) {
        continue
      }
    }

    const acumuladas = porUsuario.get(fila.userId) ?? []
    acumuladas.push(fila)
    porUsuario.set(fila.userId, acumuladas)
  }

  return porUsuario
}

export async function enviarRecordatoriosDelDia(): Promise<ResultadoEnvioRecordatorios> {
  configurarWebPush()

  const baseDeDatos = obtenerBaseDeDatos()
  const ahora = Temporal.Now.instant()
  const porUsuario = await usuariosConRecordatorioPendiente(baseDeDatos, ahora)
  const resultado: ResultadoEnvioRecordatorios = { usuarios: 0, enviados: 0, eliminados: 0 }

  for (const [usuarioId, suscripciones] of porUsuario) {
    const nombre = suscripciones[0]?.nombre ?? ''
    const carga = JSON.stringify({
      title: 'Lingua',
      body: `Hola ${nombre}, es hora de practicar coreano.`,
      url: '/panel',
    })
    const invalidos: string[] = []
    let algunEnvio = false

    for (const suscripcion of suscripciones) {
      try {
        await webpush.sendNotification(
          {
            endpoint: suscripcion.endpoint,
            keys: { p256dh: suscripcion.p256dh, auth: suscripcion.auth },
          },
          carga,
        )
        resultado.enviados += 1
        algunEnvio = true
      } catch (excepcion) {
        if (esErrorPushInvalido(excepcion)) {
          invalidos.push(suscripcion.endpoint)
        }
      }
    }

    if (invalidos.length > 0) {
      for (const endpoint of invalidos) {
        await baseDeDatos.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint))
      }
      resultado.eliminados += invalidos.length
    }

    if (algunEnvio) {
      await baseDeDatos
        .update(userXp)
        .set({ lastReminderSentAt: new Date() })
        .where(eq(userXp.userId, usuarioId))
      resultado.usuarios += 1
    }
  }

  return resultado
}
