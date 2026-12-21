import { chatConversations, chatMessages, chatPreferences, type BaseDeDatos } from '@lingua/db'
import type {
  BloqueCoreanoChatLibre,
  EsfuerzoChatLibre,
  MetadataProveedorIa,
  NivelCEFR,
  ProveedorChatLibre,
} from '@lingua/types'
import { and, asc, count, desc, eq, gt, isNull, lt, or } from 'drizzle-orm'
import { z } from 'zod'

import { obtenerBaseDeDatos } from '../base-de-datos'
import { esquemaMetadataProveedorIa } from '../ia/esquemas'
import { esEsfuerzoChatLibre, esProveedorChatLibre } from './catalogo'
import { codificarCursorChat, decodificarCursorChat } from './cursor'
import {
  esquemaBloqueCoreanoChatLibre,
  type ConversacionChatLibre,
  type MensajeChatLibre,
  type PreferenciasChatLibre,
} from './esquemas'

const CAMPOS_CONVERSACION = {
  id: chatConversations.id,
  titulo: chatConversations.titulo,
  nivelCefr: chatConversations.nivelCefr,
  proveedor: chatConversations.proveedor,
  esfuerzo: chatConversations.esfuerzo,
  resumen: chatConversations.resumen,
  resumenHasta: chatConversations.resumenHasta,
  ultimoMensajeEn: chatConversations.ultimoMensajeEn,
  createdAt: chatConversations.createdAt,
  updatedAt: chatConversations.updatedAt,
} as const

const CAMPOS_MENSAJE = {
  id: chatMessages.id,
  rol: chatMessages.rol,
  contenido: chatMessages.contenido,
  partes: chatMessages.partes,
  proveedor: chatMessages.proveedor,
  modelo: chatMessages.modelo,
  esfuerzo: chatMessages.esfuerzo,
  latenciaMs: chatMessages.latenciaMs,
  tokensEntrada: chatMessages.tokensEntrada,
  tokensSalida: chatMessages.tokensSalida,
  claveIdempotencia: chatMessages.claveIdempotencia,
  cacheHit: chatMessages.cacheHit,
  createdAt: chatMessages.createdAt,
} as const

type FilaConversacion = {
  id: string
  titulo: string
  nivelCefr: NivelCEFR
  proveedor: ProveedorChatLibre | 'deepseek' | null
  esfuerzo: string | null
  resumen: string | null
  resumenHasta: Date | null
  ultimoMensajeEn: Date
  createdAt: Date
  updatedAt: Date
}

type FilaMensaje = {
  id: string
  rol: 'usuario' | 'asistente' | 'sistema'
  contenido: string
  partes: Record<string, unknown> | null
  proveedor: ProveedorChatLibre | 'deepseek' | null
  modelo: string | null
  esfuerzo: string | null
  latenciaMs: number | null
  tokensEntrada: number | null
  tokensSalida: number | null
  claveIdempotencia: string | null
  cacheHit: boolean
  createdAt: Date
}

function mapearConversacion(fila: FilaConversacion): ConversacionChatLibre {
  return {
    id: fila.id,
    titulo: fila.titulo,
    nivelCefr: fila.nivelCefr,
    proveedor: esProveedorChatLibre(fila.proveedor) ? fila.proveedor : null,
    esfuerzo: esEsfuerzoChatLibre(fila.esfuerzo) ? fila.esfuerzo : null,
    resumen: fila.resumen,
    resumenHasta: fila.resumenHasta ? fila.resumenHasta.toISOString() : null,
    ultimoMensajeEn: fila.ultimoMensajeEn.toISOString(),
    creadoEn: fila.createdAt.toISOString(),
    actualizadoEn: fila.updatedAt.toISOString(),
  }
}

function leerBloquesDePartes(partes: Record<string, unknown> | null): BloqueCoreanoChatLibre[] {
  if (!partes) {
    return []
  }

  const resultado = z.array(esquemaBloqueCoreanoChatLibre).safeParse(partes.bloques)
  return resultado.success ? resultado.data : []
}

function leerMetadataDePartes(partes: Record<string, unknown> | null): MetadataProveedorIa | null {
  if (!partes) {
    return null
  }

  const resultado = esquemaMetadataProveedorIa.safeParse(partes.metadata)
  return resultado.success ? resultado.data : null
}

function mapearMensaje(fila: FilaMensaje): MensajeChatLibre {
  return {
    id: fila.id,
    rol: fila.rol,
    contenido: fila.contenido,
    bloques: leerBloquesDePartes(fila.partes),
    metadata: leerMetadataDePartes(fila.partes),
    proveedor: fila.proveedor,
    modelo: fila.modelo,
    esfuerzo: esEsfuerzoChatLibre(fila.esfuerzo) ? fila.esfuerzo : null,
    latenciaMs: fila.latenciaMs,
    tokensEntrada: fila.tokensEntrada,
    tokensSalida: fila.tokensSalida,
    creadoEn: fila.createdAt.toISOString(),
  }
}

export function esConflictoUnicoChat(excepcion: unknown): boolean {
  if (typeof excepcion !== 'object' || excepcion === null) {
    return false
  }

  if ('code' in excepcion && excepcion.code === '23505') {
    return true
  }

  if ('cause' in excepcion) {
    return esConflictoUnicoChat(excepcion.cause)
  }

  return false
}

export interface ListaConversacionesChat {
  conversaciones: ConversacionChatLibre[]
  siguienteCursor: string | null
  total: number
}

export async function listarConversacionesChat(
  usuarioId: string,
  opciones: { cursor?: string | null; limite?: number } = {},
): Promise<ListaConversacionesChat> {
  const baseDeDatos = obtenerBaseDeDatos()
  const limite = Math.min(Math.max(opciones.limite ?? 20, 1), 50)
  const condiciones = [eq(chatConversations.userId, usuarioId), isNull(chatConversations.deletedAt)]
  const cursor = opciones.cursor ? decodificarCursorChat(opciones.cursor) : null

  if (cursor) {
    const condicionCursor = or(
      lt(chatConversations.ultimoMensajeEn, cursor.fecha),
      and(eq(chatConversations.ultimoMensajeEn, cursor.fecha), lt(chatConversations.id, cursor.id)),
    )

    if (condicionCursor) {
      condiciones.push(condicionCursor)
    }
  }

  const [filas, filaTotal] = await Promise.all([
    baseDeDatos
      .select(CAMPOS_CONVERSACION)
      .from(chatConversations)
      .where(and(...condiciones))
      .orderBy(desc(chatConversations.ultimoMensajeEn), desc(chatConversations.id))
      .limit(limite + 1),
    baseDeDatos
      .select({ total: count() })
      .from(chatConversations)
      .where(and(eq(chatConversations.userId, usuarioId), isNull(chatConversations.deletedAt))),
  ])

  const hayMas = filas.length > limite
  const visibles = hayMas ? filas.slice(0, limite) : filas
  const ultima = visibles[visibles.length - 1]

  return {
    conversaciones: visibles.map((fila) => mapearConversacion(fila)),
    siguienteCursor:
      hayMas && ultima ? codificarCursorChat(ultima.ultimoMensajeEn, ultima.id) : null,
    total: Number(filaTotal[0]?.total ?? 0),
  }
}

export async function crearConversacionChat(
  usuarioId: string,
  entrada: {
    nivelCefr: NivelCEFR
    proveedor: ProveedorChatLibre
    esfuerzo: EsfuerzoChatLibre
  },
): Promise<ConversacionChatLibre> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .insert(chatConversations)
    .values({
      userId: usuarioId,
      nivelCefr: entrada.nivelCefr,
      proveedor: entrada.proveedor,
      esfuerzo: entrada.esfuerzo,
    })
    .returning(CAMPOS_CONVERSACION)

  if (!fila) {
    throw new Error('No se pudo crear la conversación')
  }

  return mapearConversacion(fila)
}

export async function obtenerConversacionChatPropia(
  usuarioId: string,
  id: string,
): Promise<ConversacionChatLibre | null> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .select(CAMPOS_CONVERSACION)
    .from(chatConversations)
    .where(
      and(
        eq(chatConversations.id, id),
        eq(chatConversations.userId, usuarioId),
        isNull(chatConversations.deletedAt),
      ),
    )
    .limit(1)

  return fila ? mapearConversacion(fila) : null
}

export async function actualizarConversacionChat(
  usuarioId: string,
  id: string,
  cambios: {
    titulo?: string
    proveedor?: ProveedorChatLibre
    esfuerzo?: EsfuerzoChatLibre
  },
): Promise<ConversacionChatLibre | null> {
  const baseDeDatos = obtenerBaseDeDatos()
  const actualizacion: Partial<typeof chatConversations.$inferInsert> = {}

  if (cambios.titulo !== undefined) {
    actualizacion.titulo = cambios.titulo
  }

  if (cambios.proveedor !== undefined) {
    actualizacion.proveedor = cambios.proveedor
  }

  if (cambios.esfuerzo !== undefined) {
    actualizacion.esfuerzo = cambios.esfuerzo
  }

  if (Object.keys(actualizacion).length === 0) {
    return obtenerConversacionChatPropia(usuarioId, id)
  }

  const [fila] = await baseDeDatos
    .update(chatConversations)
    .set({ ...actualizacion, updatedAt: new Date() })
    .where(
      and(
        eq(chatConversations.id, id),
        eq(chatConversations.userId, usuarioId),
        isNull(chatConversations.deletedAt),
      ),
    )
    .returning(CAMPOS_CONVERSACION)

  return fila ? mapearConversacion(fila) : null
}

export async function eliminarConversacionChat(usuarioId: string, id: string): Promise<boolean> {
  const baseDeDatos = obtenerBaseDeDatos()
  const filas = await baseDeDatos
    .update(chatConversations)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(chatConversations.id, id),
        eq(chatConversations.userId, usuarioId),
        isNull(chatConversations.deletedAt),
      ),
    )
    .returning({ id: chatConversations.id })

  return filas.length > 0
}

export interface ListaMensajesChat {
  mensajes: MensajeChatLibre[]
  siguienteCursor: string | null
}

export async function listarMensajesChat(
  usuarioId: string,
  conversacionId: string,
  opciones: { cursor?: string | null; limite?: number } = {},
): Promise<ListaMensajesChat> {
  const baseDeDatos = obtenerBaseDeDatos()
  const limite = Math.min(Math.max(opciones.limite ?? 30, 1), 50)
  const condiciones = [
    eq(chatConversations.userId, usuarioId),
    isNull(chatConversations.deletedAt),
    eq(chatMessages.conversationId, conversacionId),
  ]
  const cursor = opciones.cursor ? decodificarCursorChat(opciones.cursor) : null

  if (cursor) {
    const condicionCursor = or(
      lt(chatMessages.createdAt, cursor.fecha),
      and(eq(chatMessages.createdAt, cursor.fecha), lt(chatMessages.id, cursor.id)),
    )

    if (condicionCursor) {
      condiciones.push(condicionCursor)
    }
  }

  const filas = await baseDeDatos
    .select(CAMPOS_MENSAJE)
    .from(chatMessages)
    .innerJoin(chatConversations, eq(chatMessages.conversationId, chatConversations.id))
    .where(and(...condiciones))
    .orderBy(desc(chatMessages.createdAt), desc(chatMessages.id))
    .limit(limite + 1)

  const hayMas = filas.length > limite
  const visibles = hayMas ? filas.slice(0, limite) : filas
  const masAntiguo = visibles[visibles.length - 1]

  return {
    mensajes: [...visibles].reverse().map((fila) => mapearMensaje(fila)),
    siguienteCursor:
      hayMas && masAntiguo ? codificarCursorChat(masAntiguo.createdAt, masAntiguo.id) : null,
  }
}

export async function obtenerMensajesActivosChat(
  usuarioId: string,
  conversacionId: string,
  resumenHasta: Date | null,
): Promise<MensajeChatLibre[]> {
  const baseDeDatos = obtenerBaseDeDatos()
  const condiciones = [
    eq(chatConversations.userId, usuarioId),
    isNull(chatConversations.deletedAt),
    eq(chatMessages.conversationId, conversacionId),
  ]

  if (resumenHasta) {
    condiciones.push(gt(chatMessages.createdAt, resumenHasta))
  }

  const filas = await baseDeDatos
    .select(CAMPOS_MENSAJE)
    .from(chatMessages)
    .innerJoin(chatConversations, eq(chatMessages.conversationId, chatConversations.id))
    .where(and(...condiciones))
    .orderBy(asc(chatMessages.createdAt), asc(chatMessages.id))

  return filas.map((fila) => mapearMensaje(fila))
}

export interface MensajesPorClaveChat {
  usuario: MensajeChatLibre
  asistente: MensajeChatLibre
}

export async function buscarMensajesPorClaveChat(
  usuarioId: string,
  conversacionId: string,
  claveIdempotencia: string,
): Promise<MensajesPorClaveChat | null> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [usuario] = await baseDeDatos
    .select(CAMPOS_MENSAJE)
    .from(chatMessages)
    .innerJoin(chatConversations, eq(chatMessages.conversationId, chatConversations.id))
    .where(
      and(
        eq(chatConversations.userId, usuarioId),
        isNull(chatConversations.deletedAt),
        eq(chatMessages.conversationId, conversacionId),
        eq(chatMessages.claveIdempotencia, claveIdempotencia),
        eq(chatMessages.rol, 'usuario'),
      ),
    )
    .limit(1)

  if (!usuario) {
    return null
  }

  const [asistente] = await baseDeDatos
    .select(CAMPOS_MENSAJE)
    .from(chatMessages)
    .innerJoin(chatConversations, eq(chatMessages.conversationId, chatConversations.id))
    .where(
      and(
        eq(chatConversations.userId, usuarioId),
        isNull(chatConversations.deletedAt),
        eq(chatMessages.conversationId, conversacionId),
        eq(chatMessages.rol, 'asistente'),
        gt(chatMessages.createdAt, usuario.createdAt),
      ),
    )
    .orderBy(asc(chatMessages.createdAt), asc(chatMessages.id))
    .limit(1)

  if (!asistente) {
    return null
  }

  return {
    usuario: mapearMensaje(usuario),
    asistente: mapearMensaje(asistente),
  }
}

export async function guardarMensajesEnviadosChat(entrada: {
  usuarioId: string
  conversacionId: string
  contenidoUsuario: string
  contenidoAsistente: string
  bloques: BloqueCoreanoChatLibre[]
  metadata: MetadataProveedorIa
  proveedor: ProveedorChatLibre
  esfuerzo: EsfuerzoChatLibre
  claveIdempotencia: string
  nuevoTitulo: string | null
}): Promise<{ mensajeUsuario: MensajeChatLibre; mensajeAsistente: MensajeChatLibre }> {
  const baseDeDatos = obtenerBaseDeDatos()
  const ahora = new Date()
  const creadoAsistente = new Date(ahora.getTime() + 1)

  return baseDeDatos.transaction(async (tx) => {
    const [usuario] = await tx
      .insert(chatMessages)
      .values({
        conversationId: entrada.conversacionId,
        rol: 'usuario',
        contenido: entrada.contenidoUsuario,
        claveIdempotencia: entrada.claveIdempotencia,
        createdAt: ahora,
      })
      .returning(CAMPOS_MENSAJE)

    if (!usuario) {
      throw new Error('No se pudo guardar el mensaje de la persona')
    }

    const [asistente] = await tx
      .insert(chatMessages)
      .values({
        conversationId: entrada.conversacionId,
        rol: 'asistente',
        contenido: entrada.contenidoAsistente,
        partes: {
          bloques: entrada.bloques,
          metadata: entrada.metadata,
        },
        proveedor: esProveedorChatLibre(entrada.metadata.provider)
          ? entrada.metadata.provider
          : entrada.proveedor,
        modelo: entrada.metadata.model ?? null,
        esfuerzo: entrada.esfuerzo,
        latenciaMs: entrada.metadata.latencyMs,
        tokensEntrada: entrada.metadata.inputTokens ?? null,
        tokensSalida: entrada.metadata.outputTokens ?? null,
        cacheHit: entrada.metadata.cacheHit ?? false,
        createdAt: creadoAsistente,
      })
      .returning(CAMPOS_MENSAJE)

    if (!asistente) {
      throw new Error('No se pudo guardar la respuesta del tutor')
    }

    const actualizacion: Partial<typeof chatConversations.$inferInsert> = {
      proveedor: entrada.proveedor,
      esfuerzo: entrada.esfuerzo,
      ultimoMensajeEn: creadoAsistente,
      updatedAt: creadoAsistente,
    }

    if (entrada.nuevoTitulo) {
      actualizacion.titulo = entrada.nuevoTitulo
    }

    const actualizadas = await tx
      .update(chatConversations)
      .set(actualizacion)
      .where(
        and(
          eq(chatConversations.id, entrada.conversacionId),
          eq(chatConversations.userId, entrada.usuarioId),
          isNull(chatConversations.deletedAt),
        ),
      )
      .returning({ id: chatConversations.id })

    if (actualizadas.length === 0) {
      throw new Error('La conversación ya no está disponible')
    }

    await guardarPreferenciasChatEn(tx, entrada.usuarioId, entrada.proveedor, entrada.esfuerzo)

    return {
      mensajeUsuario: mapearMensaje(usuario),
      mensajeAsistente: mapearMensaje(asistente),
    }
  })
}

export async function guardarResumenConversacionChat(
  usuarioId: string,
  id: string,
  resumen: string,
  resumenHasta: Date,
): Promise<ConversacionChatLibre | null> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .update(chatConversations)
    .set({ resumen, resumenHasta, updatedAt: new Date() })
    .where(
      and(
        eq(chatConversations.id, id),
        eq(chatConversations.userId, usuarioId),
        isNull(chatConversations.deletedAt),
      ),
    )
    .returning(CAMPOS_CONVERSACION)

  return fila ? mapearConversacion(fila) : null
}

export async function obtenerPreferenciasChat(usuarioId: string): Promise<PreferenciasChatLibre> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .select({ proveedor: chatPreferences.proveedor, esfuerzo: chatPreferences.esfuerzo })
    .from(chatPreferences)
    .where(eq(chatPreferences.userId, usuarioId))
    .limit(1)

  return {
    proveedor: fila && esProveedorChatLibre(fila.proveedor) ? fila.proveedor : null,
    esfuerzo: fila && esEsfuerzoChatLibre(fila.esfuerzo) ? fila.esfuerzo : null,
  }
}

async function guardarPreferenciasChatEn(
  baseDeDatos: BaseDeDatos | Parameters<Parameters<BaseDeDatos['transaction']>[0]>[0],
  usuarioId: string,
  proveedor: ProveedorChatLibre,
  esfuerzo: EsfuerzoChatLibre,
): Promise<void> {
  await baseDeDatos
    .insert(chatPreferences)
    .values({ userId: usuarioId, tier: 'gratuito', proveedor, esfuerzo })
    .onConflictDoUpdate({
      target: chatPreferences.userId,
      set: { proveedor, esfuerzo, updatedAt: new Date() },
    })
}

export async function guardarPreferenciasChat(
  usuarioId: string,
  proveedor: ProveedorChatLibre,
  esfuerzo: EsfuerzoChatLibre,
): Promise<void> {
  await guardarPreferenciasChatEn(obtenerBaseDeDatos(), usuarioId, proveedor, esfuerzo)
}
