import { createDeepSeek } from '@ai-sdk/deepseek'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createGroq } from '@ai-sdk/groq'
import type { ProveedorIA } from '@lingua/types'
import type { LanguageModel } from 'ai'

import { obtenerVariableIaRequerida, variableIaDisponible, type VariableIa } from '../entorno'

export const URL_GATEWAY_IA = 'https://ai-gateway.vercel.sh/v1'

export const MODELOS_IA: Record<ProveedorIA, string> = {
  deepseek: 'deepseek/deepseek-v4.1-flash',
  gemini: 'gemini-3.6-flash',
  groq: 'openai/gpt-oss-120b',
}

export const ORDEN_PROVEEDORES_IA: ProveedorIA[] = ['deepseek', 'gemini', 'groq']

const VARIABLE_POR_PROVEEDOR: Record<ProveedorIA, VariableIa> = {
  deepseek: 'AI_GATEWAY_API_KEY',
  gemini: 'GOOGLE_AI_API_KEY',
  groq: 'GROQ_API_KEY',
}

export function proveedorConfigurado(proveedor: ProveedorIA): boolean {
  return variableIaDisponible(VARIABLE_POR_PROVEEDOR[proveedor])
}

export function proveedoresDisponibles(): ProveedorIA[] {
  return ORDEN_PROVEEDORES_IA.filter((proveedor) => proveedorConfigurado(proveedor))
}

export function crearModeloIa(proveedor: ProveedorIA): LanguageModel {
  const clave = obtenerVariableIaRequerida(VARIABLE_POR_PROVEEDOR[proveedor])

  switch (proveedor) {
    case 'deepseek':
      return createDeepSeek({ apiKey: clave, baseURL: URL_GATEWAY_IA })(MODELOS_IA.deepseek)
    case 'gemini':
      return createGoogleGenerativeAI({ apiKey: clave })(MODELOS_IA.gemini)
    case 'groq':
      return createGroq({ apiKey: clave })(MODELOS_IA.groq)
  }
}
