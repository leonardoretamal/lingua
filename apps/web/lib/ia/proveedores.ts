import { createDeepSeek } from '@ai-sdk/deepseek'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createGroq } from '@ai-sdk/groq'
import type { EsfuerzoChatLibre, ProveedorIA } from '@lingua/types'
import type { LanguageModel } from 'ai'

import {
  esProveedorChatLibre,
  mapeoEsfuerzoChatLibre,
  type OpcionesProveedorIa,
} from '../chat-libre/catalogo'
import { obtenerVariableIaRequerida, variableIaDisponible, type VariableIa } from '../entorno'

export const URL_GATEWAY_IA = 'https://ai-gateway.vercel.sh/v1'
export const URL_NVIDIA_IA = 'https://integrate.api.nvidia.com/v1'

export const MODELOS_IA: Record<ProveedorIA, string> = {
  nvidia: 'nvidia/nemotron-3-ultra-550b-a55b',
  gemini: 'gemini-3.6-flash',
  groq: 'openai/gpt-oss-120b',
  ling: 'google/gemini-2.5-flash',
  deepseek: 'deepseek/deepseek-v4.1-flash',
}

export const ORDEN_PROVEEDORES_IA: ProveedorIA[] = ['nvidia', 'gemini', 'groq', 'ling']

// Conversacion (chat, llamada y converse): NVIDIA con Nemotron 3 Ultra primero,
// Gemini despues por su mayor margen, y Groq y el gateway de Vercel al final.
export const ORDEN_PROVEEDORES_CONVERSACION: ProveedorIA[] = ['nvidia', 'gemini', 'groq', 'ling']

// Nemotron 3 Ultra responde en menos de 3 segundos con razonamiento apagado y
// alrededor de 23 segundos con el encendido; con la maquina cargada se vieron
// picos por encima de 8 segundos, asi que NVIDIA tiene 12 segundos de margen.
// Gemini, Groq y el gateway conservan margenes mas amplios por su latencia.
export const TIMEOUTS_PROVEEDORES_CONVERSACION: Partial<Record<ProveedorIA, number>> = {
  nvidia: 12000,
  gemini: 15000,
  groq: 10000,
  ling: 10000,
}

export const CASCADA_CONVERSACION = {
  proveedores: ORDEN_PROVEEDORES_CONVERSACION,
  timeoutPorProveedor: TIMEOUTS_PROVEEDORES_CONVERSACION,
}

const VARIABLE_POR_PROVEEDOR: Record<ProveedorIA, VariableIa> = {
  nvidia: 'NVIDIA_API_KEY',
  gemini: 'GOOGLE_AI_API_KEY',
  groq: 'GROQ_API_KEY',
  ling: 'AI_GATEWAY_API_KEY',
  deepseek: 'AI_GATEWAY_API_KEY',
}

export function proveedorConfigurado(proveedor: ProveedorIA): boolean {
  return variableIaDisponible(VARIABLE_POR_PROVEEDOR[proveedor])
}

export function proveedoresDisponibles(): ProveedorIA[] {
  return ORDEN_PROVEEDORES_IA.filter((proveedor) => proveedorConfigurado(proveedor))
}

export type RazonamientoIa = 'apagado' | 'alto'

export interface OpcionesModeloIa {
  // Sin la opcion se apaga el razonamiento.
  razonamiento?: RazonamientoIa
  // Esfuerzo normalizado del chat libre. Si viene, reemplaza a razonamiento.
  esfuerzo?: EsfuerzoChatLibre
}

function fetchConCuerpoExtra(campos: Record<string, unknown>): typeof fetch {
  return async (input, init) => {
    if (typeof init?.body === 'string') {
      try {
        const cuerpo = JSON.parse(init.body) as Record<string, unknown>
        init = { ...init, body: JSON.stringify({ ...cuerpo, ...campos }) }
      } catch {
        // Si el cuerpo no es JSON, se envia sin cambios.
      }
    }

    return fetch(input, init)
  }
}

// Nemotron 3 Ultra apaga el pensamiento con enable_thinking; para las tareas que
// se benefician de el, reasoning_effort lo activa. Los dos campos no se mezclan.
function camposRazonamientoNvidia(razonamiento: RazonamientoIa): Record<string, unknown> {
  return razonamiento === 'alto'
    ? { reasoning_effort: 'high' }
    : { chat_template_kwargs: { enable_thinking: false } }
}

function camposEsfuerzoNvidia(esfuerzo: EsfuerzoChatLibre): Record<string, unknown> {
  return (
    mapeoEsfuerzoChatLibre('nvidia', esfuerzo)?.cuerpoNvidia ?? {
      chat_template_kwargs: { enable_thinking: false },
    }
  )
}

// Opciones que el SDK envia al proveedor en la llamada de generacion. NVIDIA
// las recibe por el cuerpo con el fetch propio; los demas por providerOptions.
export function opcionesProveedorChatLibre(
  proveedor: ProveedorIA,
  esfuerzo: EsfuerzoChatLibre,
): OpcionesProveedorIa | undefined {
  if (!esProveedorChatLibre(proveedor)) {
    return undefined
  }

  return mapeoEsfuerzoChatLibre(proveedor, esfuerzo)?.providerOptions
}

export function crearModeloIa(
  proveedor: ProveedorIA,
  opciones: OpcionesModeloIa = {},
): LanguageModel {
  const clave = obtenerVariableIaRequerida(VARIABLE_POR_PROVEEDOR[proveedor])

  switch (proveedor) {
    case 'nvidia': {
      const campos = opciones.esfuerzo
        ? camposEsfuerzoNvidia(opciones.esfuerzo)
        : camposRazonamientoNvidia(opciones.razonamiento ?? 'apagado')

      return createDeepSeek({
        apiKey: clave,
        baseURL: URL_NVIDIA_IA,
        fetch: fetchConCuerpoExtra(campos),
      })(MODELOS_IA.nvidia)
    }
    case 'gemini':
      return createGoogleGenerativeAI({ apiKey: clave })(MODELOS_IA.gemini)
    case 'groq':
      return createGroq({ apiKey: clave })(MODELOS_IA.groq)
    case 'ling':
    case 'deepseek':
      return createDeepSeek({ apiKey: clave, baseURL: URL_GATEWAY_IA })(MODELOS_IA[proveedor])
  }
}
