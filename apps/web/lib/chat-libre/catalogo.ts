import type { JSONValue } from 'ai'

import type { EsfuerzoChatLibre, ProveedorChatLibre } from '@lingua/types'

export type OpcionesProveedorIa = Record<string, { [clave: string]: JSONValue }>

// Catalogo estatico del chat libre. Es puro a proposito: la UI lo importa sin
// leer variables de entorno del servidor. La disponibilidad real de cada
// proveedor se consulta aparte en lib/ia/proveedores.ts.

export const FECHA_CATALOGO_CHAT_LIBRE = '2026-12-21'

export const PROVEEDORES_CHAT_LIBRE = ['nvidia', 'gemini', 'groq', 'ling'] as const

export const ESFUERZOS_CHAT_LIBRE = ['rapido', 'equilibrado', 'profundo'] as const

export const ETIQUETAS_PROVEEDOR_CHAT_LIBRE: Record<ProveedorChatLibre, string> = {
  nvidia: 'NVIDIA',
  gemini: 'Gemini',
  groq: 'Groq',
  ling: 'Gateway',
}

export const ETIQUETAS_ESFUERZO_CHAT_LIBRE: Record<EsfuerzoChatLibre, string> = {
  rapido: 'Rápido',
  equilibrado: 'Equilibrado',
  profundo: 'Profundo',
}

export interface MapeoEsfuerzoChatLibre {
  cuerpoNvidia?: Record<string, unknown>
  providerOptions?: OpcionesProveedorIa
}

export interface LimiteReferenciaChatLibre {
  texto: string
  fuente: string
}

export interface InfoProveedorChatLibre {
  id: ProveedorChatLibre
  nombre: string
  modelo: string
  contexto: number
  salidaMaxima: number
  esfuerzos: readonly EsfuerzoChatLibre[]
  esfuerzoPorDefecto: EsfuerzoChatLibre
  mapeo: Partial<Record<EsfuerzoChatLibre, MapeoEsfuerzoChatLibre>>
  fuentes: readonly string[]
  fechaVerificacion: string
  limitesReferencia?: readonly LimiteReferenciaChatLibre[]
  notaCuota?: string
}

const FUENTE_NVIDIA = 'https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b/apireference'
const FUENTE_GEMINI = 'https://ai.google.dev/gemini-api/docs/models/gemini-3.6-flash'
const FUENTE_GROQ = 'https://console.groq.com/docs/model/openai/gpt-oss-120b'
const FUENTE_GATEWAY = 'https://vercel.com/ai-gateway/models/google/gemini-2.5-flash'

export const CATALOGO_PROVEEDORES_CHAT_LIBRE: Record<ProveedorChatLibre, InfoProveedorChatLibre> = {
  nvidia: {
    id: 'nvidia',
    nombre: 'NVIDIA',
    modelo: 'nvidia/nemotron-3-ultra-550b-a55b',
    contexto: 1_048_576,
    salidaMaxima: 32_768,
    esfuerzos: ['rapido', 'equilibrado', 'profundo'],
    esfuerzoPorDefecto: 'rapido',
    mapeo: {
      rapido: { cuerpoNvidia: { chat_template_kwargs: { enable_thinking: false } } },
      equilibrado: { cuerpoNvidia: { reasoning_effort: 'medium' } },
      profundo: { cuerpoNvidia: { reasoning_effort: 'high' } },
    },
    fuentes: [FUENTE_NVIDIA],
    fechaVerificacion: FECHA_CATALOGO_CHAT_LIBRE,
    limitesReferencia: [
      {
        texto:
          'Hasta 40 solicitudes por minuto y 10 000 por día por cuenta (referencia informativa del proveedor).',
        fuente: FUENTE_NVIDIA,
      },
    ],
  },
  gemini: {
    id: 'gemini',
    nombre: 'Gemini',
    modelo: 'gemini-3.6-flash',
    contexto: 1_048_576,
    salidaMaxima: 65_536,
    esfuerzos: ['rapido', 'equilibrado', 'profundo'],
    esfuerzoPorDefecto: 'rapido',
    mapeo: {
      rapido: {
        providerOptions: {
          google: { thinkingConfig: { thinkingLevel: 'minimal' } },
        },
      },
      equilibrado: {
        providerOptions: {
          google: { thinkingConfig: { thinkingLevel: 'medium' } },
        },
      },
      profundo: {
        providerOptions: {
          google: { thinkingConfig: { thinkingLevel: 'high' } },
        },
      },
    },
    fuentes: [FUENTE_GEMINI],
    fechaVerificacion: FECHA_CATALOGO_CHAT_LIBRE,
    notaCuota:
      'El proveedor no publica cifras normativas de cuota gratuita; rige tu cuota diaria de Lingua.',
  },
  groq: {
    id: 'groq',
    nombre: 'Groq',
    modelo: 'openai/gpt-oss-120b',
    contexto: 131_072,
    salidaMaxima: 65_536,
    esfuerzos: ['rapido', 'equilibrado', 'profundo'],
    esfuerzoPorDefecto: 'rapido',
    mapeo: {
      rapido: {
        providerOptions: {
          groq: { structuredOutputs: false, reasoningEffort: 'low' },
        },
      },
      equilibrado: {
        providerOptions: {
          groq: { structuredOutputs: false, reasoningEffort: 'medium' },
        },
      },
      profundo: {
        providerOptions: {
          groq: { structuredOutputs: false, reasoningEffort: 'high' },
        },
      },
    },
    fuentes: [FUENTE_GROQ],
    fechaVerificacion: FECHA_CATALOGO_CHAT_LIBRE,
    limitesReferencia: [
      {
        texto:
          'Plan gratuito: 10 solicitudes por minuto, 100 por día, 8 000 tokens por minuto y 200 000 por día (referencia informativa del proveedor).',
        fuente: FUENTE_GROQ,
      },
    ],
  },
  ling: {
    id: 'ling',
    nombre: 'Gateway',
    modelo: 'google/gemini-2.5-flash',
    contexto: 1_000_000,
    salidaMaxima: 65_535,
    esfuerzos: ['rapido', 'profundo'],
    esfuerzoPorDefecto: 'rapido',
    mapeo: {
      rapido: {
        providerOptions: {
          deepseek: { reasoningEffort: 'low' },
        },
      },
      profundo: {
        providerOptions: {
          deepseek: { reasoningEffort: 'high' },
        },
      },
    },
    fuentes: [FUENTE_GATEWAY],
    fechaVerificacion: FECHA_CATALOGO_CHAT_LIBRE,
    notaCuota:
      'El proveedor no publica cifras de solicitudes por minuto o por día para este modelo; rige tu cuota diaria de Lingua.',
  },
}

export function esProveedorChatLibre(valor: unknown): valor is ProveedorChatLibre {
  return typeof valor === 'string' && PROVEEDORES_CHAT_LIBRE.some((item) => item === valor)
}

export function esEsfuerzoChatLibre(valor: unknown): valor is EsfuerzoChatLibre {
  return typeof valor === 'string' && ESFUERZOS_CHAT_LIBRE.some((item) => item === valor)
}

export function obtenerInfoProveedorChatLibre(
  proveedor: ProveedorChatLibre,
): InfoProveedorChatLibre {
  return CATALOGO_PROVEEDORES_CHAT_LIBRE[proveedor]
}

export function esfuerzosDeProveedorChatLibre(
  proveedor: ProveedorChatLibre,
): readonly EsfuerzoChatLibre[] {
  return CATALOGO_PROVEEDORES_CHAT_LIBRE[proveedor].esfuerzos
}

export function esfuerzoSoportadoChatLibre(
  proveedor: ProveedorChatLibre,
  esfuerzo: EsfuerzoChatLibre,
): boolean {
  return CATALOGO_PROVEEDORES_CHAT_LIBRE[proveedor].esfuerzos.includes(esfuerzo)
}

export function ajustarEsfuerzoChatLibre(
  proveedor: ProveedorChatLibre,
  esfuerzo: EsfuerzoChatLibre | null | undefined,
): EsfuerzoChatLibre {
  if (esfuerzo && esfuerzoSoportadoChatLibre(proveedor, esfuerzo)) {
    return esfuerzo
  }

  return CATALOGO_PROVEEDORES_CHAT_LIBRE[proveedor].esfuerzoPorDefecto
}

export function mapeoEsfuerzoChatLibre(
  proveedor: ProveedorChatLibre,
  esfuerzo: EsfuerzoChatLibre,
): MapeoEsfuerzoChatLibre | undefined {
  return CATALOGO_PROVEEDORES_CHAT_LIBRE[proveedor].mapeo[esfuerzo]
}
