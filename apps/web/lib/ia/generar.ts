import type { LanguageModel } from 'ai'
import { generateObject } from 'ai'

import {
  esquemaResultadoCorreccionIa,
  esquemaResultadoDiarioIa,
  esquemaResultadoRetoIa,
  esquemaResultadoTestIa,
  esquemaRespuestaConversacionIa,
  type SolicitudConversacion,
  type SolicitudCorreccionRespuesta,
  type SolicitudCorreccionTest,
} from './esquemas'
import {
  promptConversacion,
  promptCorreccionDiario,
  promptCorreccionRespuesta,
  promptCorreccionTest,
  promptReto,
  type EntradaDiario,
  type EntradaReto,
} from './prompts'

const OPCIONES_PROVEEDOR = {
  google: { thinkingConfig: { thinkingLevel: 'minimal' } },
  groq: { structuredOutputs: false },
} as const

export async function generarCorreccion(
  modelo: LanguageModel,
  solicitud: SolicitudCorreccionRespuesta,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptCorreccionRespuesta(solicitud)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaResultadoCorreccionIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.2,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarCorreccionTest(
  modelo: LanguageModel,
  solicitud: SolicitudCorreccionTest,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptCorreccionTest(solicitud)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaResultadoTestIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.2,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarConversacion(
  modelo: LanguageModel,
  solicitud: SolicitudConversacion,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptConversacion(solicitud)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaRespuestaConversacionIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.7,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarCorreccionDiario(
  modelo: LanguageModel,
  entrada: EntradaDiario,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptCorreccionDiario(entrada)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaResultadoDiarioIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.3,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarReto(
  modelo: LanguageModel,
  entrada: EntradaReto,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptReto(entrada)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaResultadoRetoIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.3,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}
