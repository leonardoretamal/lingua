import { CHAT_LIMITES } from '@lingua/config'
import type { BloqueCoreanoChatLibre, EsfuerzoChatLibre, ProveedorChatLibre } from '@lingua/types'
import { z } from 'zod'

import { esquemaMetadataProveedorIa } from '../ia/esquemas'

export const esquemaProveedorIaChat = z.enum(['nvidia', 'gemini', 'groq', 'ling', 'deepseek'])

export const esquemaProveedorChatLibre = z.enum(['nvidia', 'gemini', 'groq', 'ling'])

export const esquemaEsfuerzoChatLibre = z.enum(['rapido', 'equilibrado', 'profundo'])

export const esquemaNivelCefrChat = z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'])

export const esquemaBloqueCoreanoChatLibre: z.ZodType<BloqueCoreanoChatLibre> = z.object({
  coreano: z.string().trim().min(1).max(500),
  romanizacion: z.string().trim().min(1).max(500),
  traduccion: z.string().trim().min(1).max(500),
})

export const esquemaMensajeChatLibre = z.object({
  id: z.uuid(),
  rol: z.enum(['usuario', 'asistente', 'sistema']),
  contenido: z.string(),
  bloques: z.array(esquemaBloqueCoreanoChatLibre),
  metadata: esquemaMetadataProveedorIa.nullable(),
  proveedor: esquemaProveedorIaChat.nullable(),
  modelo: z.string().nullable(),
  esfuerzo: esquemaEsfuerzoChatLibre.nullable(),
  latenciaMs: z.number().int().min(0).nullable(),
  tokensEntrada: z.number().int().min(0).nullable(),
  tokensSalida: z.number().int().min(0).nullable(),
  creadoEn: z.string(),
})

export const esquemaConversacionChatLibre = z.object({
  id: z.uuid(),
  titulo: z.string(),
  nivelCefr: esquemaNivelCefrChat,
  proveedor: esquemaProveedorChatLibre.nullable(),
  esfuerzo: esquemaEsfuerzoChatLibre.nullable(),
  resumen: z.string().nullable(),
  resumenHasta: z.string().nullable(),
  ultimoMensajeEn: z.string(),
  creadoEn: z.string(),
  actualizadoEn: z.string(),
})

export const esquemaCuotaChatLibre = z.object({
  limite: z.number().int().min(0),
  usados: z.number().int().min(0),
  restantes: z.number().int().min(0),
  fecha: z.string(),
  zonaHoraria: z.string(),
  reinicioEn: z.string(),
  tier: z.literal('gratuito'),
})

export const esquemaContextoVentanaChatLibre = z.object({
  proveedor: esquemaProveedorChatLibre,
  modelo: z.string(),
  esfuerzo: esquemaEsfuerzoChatLibre,
  ventana: z.number().int().min(1),
  usado: z.number().int().min(0),
  restante: z.number().int().min(0),
  reservaSalida: z.number().int().min(0),
  porcentaje: z.number().int().min(0).max(100),
  estimado: z.literal(true),
})

export const esquemaSugerenciasChatLibre = z.object({
  sugerencias: z.array(z.string().trim().min(1).max(160)).max(8),
  placeholder: z.string().trim().min(1).max(160),
})

export const esquemaPreferenciasChatLibre = z.object({
  proveedor: esquemaProveedorChatLibre.nullable(),
  esfuerzo: esquemaEsfuerzoChatLibre.nullable(),
})

export const esquemaContextoAprendizajeChatLibre = z.object({
  nivelCefr: esquemaNivelCefrChat,
  cursoTitulo: z.string(),
  unidadTitulo: z.string(),
  leccionTitulo: z.string(),
})

export const esquemaRespuestaListaConversacionesChatLibre = z.object({
  conversaciones: z.array(esquemaConversacionChatLibre),
  siguienteCursor: z.string().nullable(),
  total: z.number().int().min(0),
})

export const esquemaRespuestaCrearConversacionChatLibre = z.object({
  conversacion: esquemaConversacionChatLibre,
  cuota: esquemaCuotaChatLibre,
  contexto: esquemaContextoVentanaChatLibre,
  sugerencias: esquemaSugerenciasChatLibre,
  contextoAprendizaje: esquemaContextoAprendizajeChatLibre,
})

export const esquemaRespuestaDetalleConversacionChatLibre = z.object({
  conversacion: esquemaConversacionChatLibre,
  mensajes: z.array(esquemaMensajeChatLibre),
  siguienteCursor: z.string().nullable(),
  cuota: esquemaCuotaChatLibre,
  contexto: esquemaContextoVentanaChatLibre,
  sugerencias: esquemaSugerenciasChatLibre,
  preferencias: esquemaPreferenciasChatLibre,
  contextoAprendizaje: esquemaContextoAprendizajeChatLibre,
})

export const esquemaRespuestaEnviarMensajeChatLibre = z.object({
  mensajeUsuario: esquemaMensajeChatLibre,
  mensajeAsistente: esquemaMensajeChatLibre,
  conversacion: esquemaConversacionChatLibre,
  cuota: esquemaCuotaChatLibre,
  contexto: esquemaContextoVentanaChatLibre,
})

export const esquemaRespuestaActualizarConversacionChatLibre = z.object({
  conversacion: esquemaConversacionChatLibre,
  contexto: esquemaContextoVentanaChatLibre,
})

export const esquemaRespuestaCompactarChatLibre = z.object({
  conversacion: esquemaConversacionChatLibre,
  cuota: esquemaCuotaChatLibre,
  contexto: esquemaContextoVentanaChatLibre,
})

export const esquemaRespuestaMasSugerenciasChatLibre = z.object({
  sugerencias: z.array(z.string().trim().min(1).max(160)).min(3).max(5),
  cuota: esquemaCuotaChatLibre,
})

export const esquemaCrearConversacionChatLibre = z.object({
  proveedor: esquemaProveedorChatLibre.optional(),
  esfuerzo: esquemaEsfuerzoChatLibre.optional(),
})

export const esquemaListarConversacionesChatLibreQuery = z.object({
  cursor: z.string().max(400).optional(),
  limite: z.coerce.number().int().min(1).max(50).optional(),
})

export const esquemaDetalleConversacionChatLibreQuery = z.object({
  cursor: z.string().max(400).optional(),
  limite: z.coerce.number().int().min(1).max(50).optional(),
})

export const esquemaActualizarConversacionChatLibre = z
  .object({
    titulo: z.string().trim().min(1).max(100).optional(),
    proveedor: esquemaProveedorChatLibre.optional(),
    esfuerzo: esquemaEsfuerzoChatLibre.optional(),
  })
  .refine(
    (valor) =>
      valor.titulo !== undefined || valor.proveedor !== undefined || valor.esfuerzo !== undefined,
    { message: 'Indica al menos un campo para actualizar' },
  )

export const esquemaEnviarMensajeChatLibre = z.object({
  contenido: z.string().trim().min(1).max(CHAT_LIMITES.maxCaracteresMensaje),
  proveedor: esquemaProveedorChatLibre.optional(),
  esfuerzo: esquemaEsfuerzoChatLibre.optional(),
  claveIdempotencia: z.uuid(),
})

export const esquemaCompactarChatLibre = z.object({
  proveedor: esquemaProveedorChatLibre.optional(),
  esfuerzo: esquemaEsfuerzoChatLibre.optional(),
})

export const esquemaSugerenciasIaChatLibre = z.object({
  proveedor: esquemaProveedorChatLibre.optional(),
  esfuerzo: esquemaEsfuerzoChatLibre.optional(),
  conversacionId: z.uuid().optional(),
})

export const esquemaParametrosIdConversacionChat = z.object({
  id: z.uuid(),
})

export const esquemaRespuestaChatLibreIa = z.object({
  respuesta: z.string().trim().min(1).max(4000),
  bloques: z.array(esquemaBloqueCoreanoChatLibre).max(8).default([]),
})

export const esquemaResumenChatLibreIa = z.object({
  resumen: z.string().trim().min(1).max(4000),
})

export const esquemaSugerenciasIaRespuestaChatLibre = z.object({
  sugerencias: z.array(z.string().trim().min(1).max(160)).min(3).max(5),
})

export type MensajeChatLibre = z.infer<typeof esquemaMensajeChatLibre>
export type ConversacionChatLibre = z.infer<typeof esquemaConversacionChatLibre>
export type CuotaChatLibre = z.infer<typeof esquemaCuotaChatLibre>
export type ContextoVentanaChatLibre = z.infer<typeof esquemaContextoVentanaChatLibre>
export type SugerenciasChatLibre = z.infer<typeof esquemaSugerenciasChatLibre>
export type PreferenciasChatLibre = z.infer<typeof esquemaPreferenciasChatLibre>
export type ContextoAprendizajeChatLibre = z.infer<typeof esquemaContextoAprendizajeChatLibre>
export type RespuestaListaConversacionesChatLibre = z.infer<
  typeof esquemaRespuestaListaConversacionesChatLibre
>
export type RespuestaCrearConversacionChatLibre = z.infer<
  typeof esquemaRespuestaCrearConversacionChatLibre
>
export type RespuestaDetalleConversacionChatLibre = z.infer<
  typeof esquemaRespuestaDetalleConversacionChatLibre
>
export type RespuestaEnviarMensajeChatLibre = z.infer<typeof esquemaRespuestaEnviarMensajeChatLibre>
export type RespuestaActualizarConversacionChatLibre = z.infer<
  typeof esquemaRespuestaActualizarConversacionChatLibre
>
export type RespuestaCompactarChatLibre = z.infer<typeof esquemaRespuestaCompactarChatLibre>
export type RespuestaMasSugerenciasChatLibre = z.infer<
  typeof esquemaRespuestaMasSugerenciasChatLibre
>
export type RespuestaChatLibreIa = z.infer<typeof esquemaRespuestaChatLibreIa>
export type ResumenChatLibreIa = z.infer<typeof esquemaResumenChatLibreIa>
export type SugerenciasIaRespuestaChatLibre = z.infer<typeof esquemaSugerenciasIaRespuestaChatLibre>

export type { EsfuerzoChatLibre, ProveedorChatLibre }
