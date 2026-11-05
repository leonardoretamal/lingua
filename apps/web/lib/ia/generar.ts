import type { LanguageModel } from 'ai'
import { generateObject, generateText } from 'ai'

import { normalizarResultadoReto } from '../reto-normalizacion'
import {
  esquemaEvaluacionChatIa,
  esquemaResultadoAclaracionIa,
  esquemaResultadoCorreccionIa,
  esquemaResultadoDiarioIa,
  esquemaResultadoDiagnosticoIa,
  esquemaResultadoExplicacionIa,
  esquemaResultadoTestIa,
  esquemaEvaluacionLlamadaIa,
  esquemaRespuestaConversacionIa,
  type SolicitudConversacion,
  type SolicitudCorreccionRespuesta,
  type SolicitudCorreccionTest,
  type SolicitudDiagnostico,
  type SolicitudExplicacion,
  type SolicitudRefutacion,
} from './esquemas'
import {
  promptAclaracionDiario,
  promptChat,
  promptChatEvaluacion,
  promptConversacion,
  promptCorreccionDiario,
  promptCorreccionRespuesta,
  promptCorreccionTest,
  promptDiagnosticoRepaso,
  promptExplicacion,
  promptLlamada,
  promptLlamadaEvaluacion,
  promptLlamadaLeccion,
  promptRefutacion,
  promptReto,
  type EntradaAclaracionDiario,
  type EntradaChat,
  type EntradaDiagnosticoRepaso,
  type EntradaDiario,
  type EntradaExplicacion,
  type EntradaLlamadaLeccion,
  type EntradaRefutacion,
  type EntradaReto,
} from './prompts'

const OPCIONES_PROVEEDOR = {
  google: { thinkingConfig: { thinkingLevel: 'minimal' } },
  // GPT OSS 120B gasta tokens en razonamiento antes de emitir el JSON; con
  // esfuerzo bajo el objeto entra completo y la latencia se mantiene.
  groq: { structuredOutputs: false, reasoningEffort: 'low' },
} as const

// Una respuesta de conversacion es una frase corta, pero el tope tambien
// cubre el razonamiento y el JSON del proveedor; por debajo de 1000 la salida
// de Groq se truncaba y la cascada fallaba con json_validate_failed.
const MAX_TOKENS_CONVERSACION = 1200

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

export async function generarDiagnostico(
  modelo: LanguageModel,
  solicitud: SolicitudDiagnostico,
  signal: AbortSignal,
) {
  const entrada: EntradaDiagnosticoRepaso = {
    tipo: solicitud.tipo,
    consigna: solicitud.consigna,
    objetivo: solicitud.objetivo,
    respuesta: solicitud.respuesta,
    explicacion: solicitud.explicacion,
    nivel: solicitud.nivel,
  }
  const { sistema, usuario } = promptDiagnosticoRepaso(entrada)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaResultadoDiagnosticoIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.3,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarExplicacion(
  modelo: LanguageModel,
  solicitud: SolicitudExplicacion,
  signal: AbortSignal,
) {
  const entrada: EntradaExplicacion = {
    tipo: solicitud.tipo,
    consigna: solicitud.consigna,
    respuesta: solicitud.respuesta,
    correccion: solicitud.correccion,
    explicacion: solicitud.explicacion,
    pregunta: solicitud.pregunta,
    nivel: solicitud.nivel,
  }
  const { sistema, usuario } = promptExplicacion(entrada)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaResultadoExplicacionIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.4,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarRefutacion(
  modelo: LanguageModel,
  solicitud: SolicitudRefutacion,
  signal: AbortSignal,
) {
  const entrada: EntradaRefutacion = {
    tipo: solicitud.tipo,
    consigna: solicitud.consigna,
    objetivo: solicitud.objetivo,
    alternativas: solicitud.alternativas,
    regla: solicitud.regla,
    respuesta: solicitud.respuesta,
    justificacion: solicitud.justificacion,
    resultadoPrevio: solicitud.resultadoPrevio,
  }
  const { sistema, usuario } = promptRefutacion(entrada)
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

export async function generarAclaracionDiario(
  modelo: LanguageModel,
  entrada: EntradaAclaracionDiario,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptAclaracionDiario(entrada)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaResultadoAclaracionIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.3,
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
  // Con contexto de progreso se usa el prompt de llamada, que limita los
  // temas a la unidad actual y las anteriores. Sin contexto se conserva el
  // prompt de conversacion libre de las lecciones.
  const { sistema, usuario } = solicitud.contexto
    ? promptLlamada(solicitud)
    : promptConversacion(solicitud)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaRespuestaConversacionIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.7,
    maxOutputTokens: MAX_TOKENS_CONVERSACION,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarChat(
  modelo: LanguageModel,
  entrada: EntradaChat,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptChat(entrada)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaRespuestaConversacionIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.8,
    maxOutputTokens: MAX_TOKENS_CONVERSACION,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarLlamadaLeccion(
  modelo: LanguageModel,
  entrada: EntradaLlamadaLeccion,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptLlamadaLeccion(entrada)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaRespuestaConversacionIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.8,
    maxOutputTokens: MAX_TOKENS_CONVERSACION,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarEvaluacionChat(
  modelo: LanguageModel,
  entrada: EntradaChat,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptChatEvaluacion(entrada)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaEvaluacionChatIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.2,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return object
}

export async function generarEvaluacionLlamada(
  modelo: LanguageModel,
  entrada: EntradaLlamadaLeccion,
  signal: AbortSignal,
) {
  const { sistema, usuario } = promptLlamadaEvaluacion(entrada)
  const { object } = await generateObject({
    model: modelo,
    schema: esquemaEvaluacionLlamadaIa,
    system: sistema,
    prompt: usuario,
    temperature: 0.2,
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
  // generateText con un normalizador tolerante evita que un proveedor tumbe
  // la cascada por devolver otro nombre de campo o un JSON envuelto en texto.
  const { text } = await generateText({
    model: modelo,
    system: sistema,
    prompt: usuario,
    temperature: 0.3,
    abortSignal: signal,
    providerOptions: OPCIONES_PROVEEDOR,
  })

  return normalizarResultadoReto(text)
}
