import { createDeepSeek } from '@ai-sdk/deepseek'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createGroq } from '@ai-sdk/groq'
import type { ProveedorIA } from '@lingua/types'
import type { LanguageModel } from 'ai'

import { obtenerVariableIaRequerida, variableIaDisponible, type VariableIa } from '../entorno'

export const URL_GATEWAY_IA = 'https://ai-gateway.vercel.sh/v1'
export const URL_NVIDIA_IA = 'https://integrate.api.nvidia.com/v1'

export const MODELOS_IA: Record<ProveedorIA, string> = {
  nvidia: 'nvidia/nemotron-3-super-120b-a12b',
  gemini: 'gemini-3.6-flash',
  groq: 'openai/gpt-oss-120b',
  ling: 'google/gemini-2.5-flash',
  deepseek: 'deepseek/deepseek-v4.1-flash',
}

export const ORDEN_PROVEEDORES_IA: ProveedorIA[] = ['gemini', 'groq', 'ling', 'nvidia']

// Conversacion (chat, llamada y converse): Groq primero por latencia, Gemini
// con margen acotado, el gateway de Vercel antes de NVIDIA (la cuenta actual
// no tiene acceso a NVIDIA NIM y responde 404) y NVIDIA al final.
export const ORDEN_PROVEEDORES_CONVERSACION: ProveedorIA[] = ['groq', 'gemini', 'ling', 'nvidia']

// Groq y Gemini son los que sostienen la conversacion; Gemini necesita mas
// margen y NVIDIA no responde en este endpoint, asi que no se espera de mas.
export const TIMEOUTS_PROVEEDORES_CONVERSACION: Partial<Record<ProveedorIA, number>> = {
  groq: 10000,
  gemini: 15000,
  ling: 10000,
  nvidia: 6000,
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

export function crearModeloIa(proveedor: ProveedorIA): LanguageModel {
  const clave = obtenerVariableIaRequerida(VARIABLE_POR_PROVEEDOR[proveedor])

  switch (proveedor) {
    case 'nvidia':
      return createDeepSeek({
        apiKey: clave,
        baseURL: URL_NVIDIA_IA,
        fetch: fetchConCuerpoExtra({ chat_template_kwargs: { enable_thinking: false } }),
      })(MODELOS_IA.nvidia)
    case 'gemini':
      return createGoogleGenerativeAI({ apiKey: clave })(MODELOS_IA.gemini)
    case 'groq':
      return createGroq({ apiKey: clave })(MODELOS_IA.groq)
    case 'ling':
    case 'deepseek':
      return createDeepSeek({ apiKey: clave, baseURL: URL_GATEWAY_IA })(MODELOS_IA[proveedor])
  }
}
