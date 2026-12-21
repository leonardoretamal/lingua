// Contratos de integración del chat libre: catálogo, opciones por proveedor,
// normalización, esquemas de respuesta y reglas de ventana de contexto.

import { CATALOGO_PROVEEDORES_CHAT_LIBRE } from '../../../lib/chat-libre/catalogo.ts'
import { calcularUsoContexto } from '../../../lib/chat-libre/contexto-ventana.ts'
import {
  esquemaMensajeChatLibre,
  esquemaRespuestaActualizarConversacionChatLibre,
  esquemaRespuestaChatLibreIa,
  esquemaRespuestaCompactarChatLibre,
  esquemaRespuestaCrearConversacionChatLibre,
  esquemaRespuestaDetalleConversacionChatLibre,
  esquemaRespuestaEnviarMensajeChatLibre,
  esquemaRespuestaListaConversacionesChatLibre,
  esquemaRespuestaMasSugerenciasChatLibre,
  esquemaSugerenciasIaRespuestaChatLibre,
} from '../../../lib/chat-libre/esquemas.ts'
import {
  normalizarRespuestaChatLibre,
  normalizarSugerenciasChatLibre,
} from '../../../lib/chat-libre/normalizacion.ts'
import { promptChatLibre } from '../../../lib/chat-libre/prompts.ts'
import { obtenerSugerenciasDeterministas } from '../../../lib/chat-libre/sugerencias.ts'
import { esquemaMetadataProveedorIa } from '../../../lib/ia/esquemas.ts'
import { opcionesProveedorChatLibre } from '../../../lib/ia/proveedores.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Opciones de proveedor para el chat libre')

comprobarIgual(
  opcionesProveedorChatLibre('gemini', 'rapido'),
  { google: { thinkingConfig: { thinkingLevel: 'minimal' } } },
  'Gemini recibe thinkingLevel minimal en Rápido',
)
comprobarIgual(
  opcionesProveedorChatLibre('gemini', 'equilibrado'),
  { google: { thinkingConfig: { thinkingLevel: 'medium' } } },
  'Gemini recibe thinkingLevel medium en Equilibrado',
)
comprobarIgual(
  opcionesProveedorChatLibre('gemini', 'profundo'),
  { google: { thinkingConfig: { thinkingLevel: 'high' } } },
  'Gemini recibe thinkingLevel high en Profundo',
)
comprobarIgual(
  opcionesProveedorChatLibre('groq', 'rapido'),
  { groq: { structuredOutputs: false, reasoningEffort: 'low' } },
  'Groq recibe structuredOutputs false y reasoningEffort low',
)
comprobarIgual(
  opcionesProveedorChatLibre('groq', 'profundo'),
  { groq: { structuredOutputs: false, reasoningEffort: 'high' } },
  'Groq recibe reasoningEffort high en Profundo',
)
comprobarIgual(
  opcionesProveedorChatLibre('ling', 'rapido'),
  { deepseek: { reasoningEffort: 'low' } },
  'Gateway recibe reasoningEffort low por createDeepSeek',
)
comprobarIgual(
  opcionesProveedorChatLibre('ling', 'profundo'),
  { deepseek: { reasoningEffort: 'high' } },
  'Gateway recibe reasoningEffort high por createDeepSeek',
)
comprobar(
  opcionesProveedorChatLibre('nvidia', 'rapido') === undefined,
  'NVIDIA no usa providerOptions: su esfuerzo va en el cuerpo de la petición',
)
comprobar(
  opcionesProveedorChatLibre('deepseek', 'rapido') === undefined,
  'DeepSeek no recibe opciones del chat libre',
)
comprobarIgual(
  CATALOGO_PROVEEDORES_CHAT_LIBRE.nvidia.mapeo.profundo?.cuerpoNvidia,
  { reasoning_effort: 'high' },
  'NVIDIA conserva su mapeo de cuerpo para Profundo',
)

describir('Metadata del proveedor con campos técnicos')

comprobar(
  esquemaMetadataProveedorIa.safeParse({
    provider: 'nvidia',
    isFallback: false,
    latencyMs: 1200,
    model: 'nvidia/nemotron-3-ultra-550b-a55b',
    effort: 'equilibrado',
    inputTokens: 300,
    outputTokens: 90,
  }).success,
  'la metadata acepta modelo, esfuerzo y tokens opcionales',
)
comprobar(
  !esquemaMetadataProveedorIa.safeParse({
    provider: 'proveedor-raro',
    isFallback: false,
    latencyMs: 10,
  }).success,
  'un proveedor desconocido se rechaza',
)

describir('Respuesta de IA normalizada contra su esquema')

const brutoModelo = JSON.stringify({
  mensaje: {
    respuesta: 'Para saludar puedes decir:',
    blocks: [
      { hangul: '안녕하세요', romanization: 'annyeonghaseyo', translation: 'hola (formal)' },
      { coreano: '감사합니다', romanización: 'gamsahamnida', traducción: 'gracias' },
    ],
  },
})
const respuestaNormalizada = normalizarRespuestaChatLibre(brutoModelo)
comprobar(
  esquemaRespuestaChatLibreIa.safeParse(respuestaNormalizada).success,
  'una salida realista de la IA pasa el esquema tras normalizarla',
)
const respuestaParseada = esquemaRespuestaChatLibreIa.parse(respuestaNormalizada)
comprobarIgual(respuestaParseada.bloques.length, 2, 'se conservan los dos bloques de coreano')
comprobarIgual(
  respuestaParseada.bloques[0]?.coreano,
  '안녕하세요',
  'el hangul se conserva en el primer bloque',
)
comprobarIgual(
  respuestaParseada.bloques[0]?.romanizacion,
  'annyeonghaseyo',
  'la romanización se normaliza al nombre canónico',
)
comprobarIgual(
  respuestaParseada.bloques[1]?.traduccion,
  'gracias',
  'la traducción se normaliza al nombre canónico',
)
comprobar(
  !esquemaRespuestaChatLibreIa.safeParse({
    respuesta: 'Hola',
    bloques: [{ coreano: '안녕', romanizacion: 'annyeong' }],
  }).success,
  'un bloque incompleto sin traducción se rechaza',
)

const sugerenciasNormalizadas = normalizarSugerenciasChatLibre(
  JSON.stringify({
    sugerencias: [
      '¿Cómo digo la hora en coreano?',
      '¿Me explicas la partícula 은/는?',
      '¿Cómo funciona el reto semanal?',
    ],
  }),
)
comprobar(
  esquemaSugerenciasIaRespuestaChatLibre.safeParse(sugerenciasNormalizadas).success,
  'tres sugerencias de IA pasan el esquema',
)
comprobar(
  !esquemaSugerenciasIaRespuestaChatLibre.safeParse({ sugerencias: ['solo una'] }).success,
  'menos de tres sugerencias se rechaza',
)

describir('Contratos de respuesta de las rutas')

const idConversacion = '11111111-1111-4111-8111-111111111111'
const idMensajeUsuario = '22222222-2222-4222-8222-222222222222'
const idMensajeAsistente = '33333333-3333-4333-8333-333333333333'
const conversacion = {
  id: idConversacion,
  titulo: '¿Cómo digo hola?',
  nivelCefr: 'A2',
  proveedor: 'gemini',
  esfuerzo: 'equilibrado',
  resumen: null,
  resumenHasta: null,
  ultimoMensajeEn: '2026-12-21T10:00:00.000Z',
  creadoEn: '2026-12-21T09:59:00.000Z',
  actualizadoEn: '2026-12-21T10:00:00.000Z',
}
const cuota = {
  limite: 50,
  usados: 2,
  restantes: 48,
  fecha: '2026-12-21',
  zonaHoraria: 'America/Lima',
  reinicioEn: '2026-12-22T05:00:00Z',
  tier: 'gratuito',
}
const contexto = {
  proveedor: 'gemini',
  modelo: 'gemini-3.6-flash',
  esfuerzo: 'equilibrado',
  ventana: 1_048_576,
  usado: 2400,
  restante: 1_044_976,
  reservaSalida: 1200,
  porcentaje: 0,
  estimado: true,
}
const mensajeUsuario = {
  id: idMensajeUsuario,
  rol: 'usuario',
  contenido: '¿Cómo digo hola?',
  bloques: [],
  metadata: null,
  proveedor: null,
  modelo: null,
  esfuerzo: null,
  latenciaMs: null,
  tokensEntrada: null,
  tokensSalida: null,
  creadoEn: '2026-12-21T09:59:30.000Z',
}
const mensajeAsistente = {
  id: idMensajeAsistente,
  rol: 'asistente',
  contenido: 'Se dice así.',
  bloques: [{ coreano: '안녕하세요', romanizacion: 'annyeonghaseyo', traduccion: 'hola' }],
  metadata: {
    provider: 'gemini',
    isFallback: true,
    fallbackReason: 'nvidia:tiempo',
    latencyMs: 800,
    model: 'gemini-3.6-flash',
    effort: 'equilibrado',
    inputTokens: 500,
    outputTokens: 80,
  },
  proveedor: 'gemini',
  modelo: 'gemini-3.6-flash',
  esfuerzo: 'equilibrado',
  latenciaMs: 800,
  tokensEntrada: 500,
  tokensSalida: 80,
  creadoEn: '2026-12-21T10:00:00.000Z',
}
const sugerencias = {
  sugerencias: ['¿Cómo digo la hora?', '¿Qué es el modo audio?', '¿Cómo funciona el reto semanal?'],
  placeholder: 'Pregúntame cómo decir la hora en coreano',
}
const contextoAprendizaje = {
  nivelCefr: 'A2',
  cursoTitulo: 'Coreano A2',
  unidadTitulo: 'Rutina diaria',
  leccionTitulo: 'La hora en coreano',
}

comprobar(
  esquemaRespuestaListaConversacionesChatLibre.safeParse({
    conversaciones: [conversacion],
    siguienteCursor: null,
    total: 1,
  }).success,
  'la respuesta de lista de conversaciones pasa el contrato',
)
comprobar(
  esquemaRespuestaCrearConversacionChatLibre.safeParse({
    conversacion,
    cuota,
    contexto,
    sugerencias,
    contextoAprendizaje,
  }).success,
  'la respuesta de crear conversación pasa el contrato',
)
comprobar(
  esquemaRespuestaDetalleConversacionChatLibre.safeParse({
    conversacion,
    mensajes: [mensajeUsuario, mensajeAsistente],
    siguienteCursor: null,
    cuota,
    contexto,
    sugerencias,
    preferencias: { proveedor: 'gemini', esfuerzo: 'equilibrado' },
    contextoAprendizaje,
  }).success,
  'la respuesta de detalle con paginación pasa el contrato',
)
comprobar(
  esquemaRespuestaEnviarMensajeChatLibre.safeParse({
    mensajeUsuario,
    mensajeAsistente,
    conversacion,
    cuota,
    contexto,
  }).success,
  'la respuesta de envío con metadata de respaldo pasa el contrato',
)
comprobar(
  esquemaRespuestaActualizarConversacionChatLibre.safeParse({ conversacion, contexto }).success,
  'la respuesta de actualizar proveedor y esfuerzo pasa el contrato',
)
comprobar(
  esquemaRespuestaCompactarChatLibre.safeParse({ conversacion, cuota, contexto }).success,
  'la respuesta de compactar pasa el contrato',
)
comprobar(
  esquemaRespuestaMasSugerenciasChatLibre.safeParse({
    sugerencias: sugerencias.sugerencias,
    cuota,
  }).success,
  'la respuesta de más ideas pasa el contrato',
)
comprobar(
  !esquemaRespuestaEnviarMensajeChatLibre.safeParse({
    mensajeUsuario,
    mensajeAsistente: {
      ...mensajeAsistente,
      metadata: { ...mensajeAsistente.metadata, provider: 'otro' },
    },
    conversacion,
    cuota,
    contexto,
  }).success,
  'una metadata con proveedor desconocido se rechaza',
)
comprobar(
  esquemaMensajeChatLibre.safeParse({
    ...mensajeAsistente,
    metadata: null,
    proveedor: null,
    modelo: null,
    esfuerzo: null,
    latenciaMs: null,
    tokensEntrada: null,
    tokensSalida: null,
  }).success,
  'un mensaje antiguo sin metadata sigue siendo válido',
)

describir('Reglas de ventana por proveedor')

for (const [proveedor, info] of Object.entries(CATALOGO_PROVEEDORES_CHAT_LIBRE)) {
  const uso = calcularUsoContexto({
    ventana: info.contexto,
    tokensSistema: 2500,
    resumen: null,
    mensajes: [{ contenido: '안녕하세요' }],
    reservaSalida: 1200,
    mensajeNuevo: '¿Cómo se dice hola?',
  })
  comprobar(
    uso.restante > 0 && uso.cabeNuevo,
    `${proveedor} tiene espacio de sobra para un mensaje corto`,
  )
  comprobar(
    uso.usado < info.contexto,
    `${proveedor} usa menos que su ventana declarada en un mensaje corto`,
  )
}
const usoGroqLleno = calcularUsoContexto({
  ventana: CATALOGO_PROVEEDORES_CHAT_LIBRE.groq.contexto,
  tokensSistema: 3000,
  resumen: null,
  mensajes: [{ contenido: '가'.repeat(140000) }],
  reservaSalida: 1200,
  mensajeNuevo: 'hola',
})
comprobar(!usoGroqLleno.cabeNuevo, 'Groq bloquea un mensaje que no cabe en su ventana')
comprobarIgual(usoGroqLleno.restante, 0, 'Groq deja el restante en cero cuando no cabe')

describir('Contexto y sugerencias para el prompt')

const contextoPrompt = {
  nivelCefr: 'A1',
  cursoTitulo: 'Coreano A1',
  unidadTitulo: 'La hora',
  leccionTitulo: 'Preguntar la hora',
  temas: ['La hora', 'Números'],
  temasPasados: [{ nivelCefr: 'A0', unidadTitulo: 'Introducción', temas: ['Hangul'] }],
  erroresPendientes: [{ descripcion: 'Partícula 은/는', origen: 'texto' }],
  vocabularioDebil: ['시간'],
  dificultades: ['hora', 'gramatica', 'vocabulario'],
}
const prompt = promptChatLibre({
  contexto: contextoPrompt,
  resumen: null,
  historial: [],
  mensajeUsuario: '¿Cómo pregunto la hora?',
})
comprobar(prompt.sistema.includes('A1'), 'el prompt declara el nivel CEFR')
comprobar(prompt.usuario.includes('A0'), 'el prompt incluye los temas pasados')
comprobar(prompt.usuario.includes('시간'), 'el prompt incluye el vocabulario débil')
comprobar(prompt.usuario.includes('La hora'), 'el prompt incluye la unidad actual')
comprobar(
  !prompt.sistema.includes('¿Cómo pregunto la hora?'),
  'el mensaje de la persona no entra en el system prompt',
)
const sugerenciasA1 = obtenerSugerenciasDeterministas(contextoPrompt)
comprobar(
  sugerenciasA1.sugerencias.some((item) => item.includes('hora')),
  'las sugerencias usan la unidad y la dificultad de hora',
)
comprobar(
  sugerenciasA1.placeholder.includes('hora'),
  'el placeholder se adapta a la dificultad detectada',
)
