import type {
  ContextoChat,
  ContextoLlamada,
  ContextoLlamadaLeccion,
  MensajeAclaracion,
  MensajeConversacion,
  MetadataProveedorIa,
  ResultadoAclaracionIa,
  ResultadoChatIa,
  ResultadoCorreccionIa,
  ResultadoDiarioIa,
  ResultadoDiagnosticoIa,
  ResultadoExplicacionIa,
  ResultadoEvaluacionChatIa,
  ResultadoEvaluacionLlamadaIa,
  ResultadoLlamadaIa,
  ResultadoRetoIa,
  ResultadoTestIa,
  RespuestaConversacion,
} from '@lingua/types'
import { z } from 'zod'

export const TIPOS_CORREGIBLES_IA = [
  'escribir-coreano',
  'completar-hueco',
  'construir-oracion',
  'detectar-error',
] as const

export const esquemaMetadataProveedorIa: z.ZodType<MetadataProveedorIa> = z.object({
  provider: z.enum(['nvidia', 'gemini', 'groq', 'ling', 'deepseek']),
  isFallback: z.boolean(),
  fallbackReason: z.string().max(200).optional(),
  latencyMs: z.number().int().min(0),
  cacheHit: z.boolean().optional(),
  model: z.string().optional(),
  effort: z.string().optional(),
  inputTokens: z.number().int().min(0).optional(),
  outputTokens: z.number().int().min(0).optional(),
})

export const esquemaSolicitudCorreccionRespuesta = z.object({
  modo: z.literal('respuesta'),
  tipo: z.enum(TIPOS_CORREGIBLES_IA),
  consigna: z.string().min(1).max(1000),
  objetivo: z.string().min(1).max(1000),
  alternativas: z.array(z.string().min(1).max(500)).max(10).optional(),
  regla: z.string().max(500).optional(),
  respuesta: z.string().min(1).max(1000),
})

export const esquemaSolicitudCorreccionTest = z.object({
  modo: z.literal('test'),
  preguntas: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        enunciado: z.string().min(1).max(500),
        respuestaEsperada: z.string().max(500).optional(),
        respuesta: z.string().min(1).max(1000),
      }),
    )
    .min(1)
    .max(40),
})

export const TIPOS_REFUTABLES_IA = [
  'escribir-coreano',
  'completar-hueco',
  'construir-oracion',
  'detectar-error',
  'pronunciar',
  'dictado',
] as const

export const esquemaSolicitudRefutacion = z.object({
  tipo: z.enum(TIPOS_REFUTABLES_IA),
  consigna: z.string().min(1).max(1000),
  objetivo: z.string().min(1).max(1000),
  alternativas: z.array(z.string().min(1).max(500)).max(10).optional(),
  regla: z.string().max(500).optional(),
  respuesta: z.string().min(1).max(1000),
  justificacion: z.string().min(1).max(500),
  resultadoPrevio: z.object({
    isCorrect: z.boolean(),
    score: z.number().int().min(0).max(100),
    feedback: z.string().max(1000),
    correction: z.string().max(1000),
  }),
})

export const esquemaSolicitudCorreccion = z.discriminatedUnion('modo', [
  esquemaSolicitudCorreccionRespuesta,
  esquemaSolicitudCorreccionTest,
])

export type SolicitudCorreccion = z.infer<typeof esquemaSolicitudCorreccion>
export type SolicitudCorreccionRespuesta = z.infer<typeof esquemaSolicitudCorreccionRespuesta>
export type SolicitudCorreccionTest = z.infer<typeof esquemaSolicitudCorreccionTest>
export type SolicitudRefutacion = z.infer<typeof esquemaSolicitudRefutacion>

export const esquemaResultadoAclaracionIa: z.ZodType<ResultadoAclaracionIa> = z.object({
  correccion: z.string().min(1),
  explicacion: z.string().min(1),
})

export const esquemaMensajeAclaracion: z.ZodType<MensajeAclaracion> = z.object({
  rol: z.enum(['usuario', 'asistente']),
  texto: z.string(),
  creadoEn: z.string(),
})

export const esquemaSolicitudAclaracion = z.object({
  mensaje: z.string().trim().min(1).max(200),
})

export const esquemaRespuestaAclaracion = z.object({
  respuesta: esquemaResultadoAclaracionIa,
  metadata: esquemaMetadataProveedorIa,
  aclaraciones: z.array(esquemaMensajeAclaracion),
})

export type RespuestaAclaracion = z.infer<typeof esquemaRespuestaAclaracion>

export const esquemaResultadoCorreccionIa: z.ZodType<ResultadoCorreccionIa> = z.object({
  isCorrect: z.boolean(),
  score: z.number().int().min(0).max(100),
  feedback: z.string().min(1),
  correction: z.string(),
  explanation: z.string().optional(),
  grammarRuleApplied: z.string().optional(),
  nextHint: z.string().optional(),
})

export const esquemaResultadoTestIa: z.ZodType<ResultadoTestIa> = z.object({
  puntaje: z.number().int().min(0).max(100),
  resumen: z.string().min(1),
  preguntas: z.array(
    z.object({
      id: z.string().min(1),
      correcto: z.boolean(),
      puntaje: z.number().int().min(0).max(100),
      feedback: z.string().min(1),
    }),
  ),
})

export const esquemaResultadoDiarioIa: z.ZodType<ResultadoDiarioIa> = z.object({
  correction: z.string().min(1),
  feedback: z.string().min(1),
  score: z.number().int().min(0).max(100),
  traduccion: z.string().min(1),
  sugerencia: z.string().optional(),
})

export const esquemaResultadoRetoIa: z.ZodType<ResultadoRetoIa> = z.object({
  oraciones: z
    .array(
      z.object({
        indice: z.number().int().min(1).max(5),
        correcto: z.boolean(),
        puntaje: z.number().int().min(0).max(100),
        feedback: z.string(),
      }),
    )
    .length(5),
  resumen: z.string().min(1),
  puntaje: z.number().int().min(0).max(100),
})

export const esquemaContextoLlamada: z.ZodType<ContextoLlamada> = z.object({
  cursoTitulo: z.string().min(1).max(200),
  nivelCefr: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  unidadTitulo: z.string().min(1).max(200),
  leccionTitulo: z.string().min(1).max(200),
  temas: z.array(z.string().min(1).max(200)).min(1).max(10),
  temasPasados: z
    .array(
      z.object({
        nivelCefr: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
        unidadTitulo: z.string().min(1).max(200),
        temas: z.array(z.string().min(1).max(200)).min(1).max(10),
      }),
    )
    .max(60)
    .optional(),
})

export const esquemaContextoLlamadaLeccion: z.ZodType<ContextoLlamadaLeccion> = z.object({
  leccionSlug: z.string().min(1).max(200),
  tituloLeccion: z.string().min(1).max(200),
  unidadTitulo: z.string().min(1).max(200),
  nivel: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  tema: z.string().min(1).max(200),
  situacion: z.string().min(1).max(300).optional(),
  frases: z.array(z.string().min(1).max(200)).max(12).optional(),
  rol: z.string().min(1).max(300).optional(),
  objetivo: z.string().min(1).max(300).optional(),
  rubrica: z.array(z.string().min(1).max(300)).max(6).optional(),
  turnos: z.number().int().min(3).max(7).optional(),
})

export const esquemaMensajeLlamada = z.object({
  rol: z.enum(['usuario', 'asistente']),
  coreano: z.string().min(1).max(1000),
  romanizacion: z.string().max(1000).optional(),
  traduccion: z.string().max(1000).optional(),
})

export const esquemaSolicitudLlamada = z.discriminatedUnion('accion', [
  z.object({
    accion: z.literal('iniciar'),
    contexto: esquemaContextoLlamadaLeccion,
  }),
  z.object({
    accion: z.literal('responder'),
    contexto: esquemaContextoLlamadaLeccion,
    historial: z.array(esquemaMensajeLlamada).min(1).max(20),
  }),
  z.object({
    accion: z.literal('evaluar'),
    contexto: esquemaContextoLlamadaLeccion,
    historial: z.array(esquemaMensajeLlamada).min(1).max(20),
  }),
])

export type SolicitudLlamada = z.infer<typeof esquemaSolicitudLlamada>

export const esquemaEvaluacionLlamadaIa: z.ZodType<ResultadoEvaluacionLlamadaIa> = z.object({
  puntaje: z.number().int().min(0).max(100),
  feedback: z.string().min(1),
  resumen: z.string().optional(),
})

export const esquemaResultadoLlamadaIa: z.ZodType<ResultadoLlamadaIa> = z.object({
  aprobado: z.boolean(),
  puntaje: z.number().int().min(0).max(100),
  feedback: z.string().min(1),
  resumen: z.string().optional(),
})

export const esquemaSolicitudConversacion = z.object({
  historial: z
    .array(
      z.object({
        rol: z.enum(['usuario', 'asistente']),
        coreano: z.string().min(1).max(1000),
        romanizacion: z.string().max(1000).optional(),
        traduccion: z.string().max(1000).optional(),
      }),
    )
    .min(1)
    .max(20),
  nivel: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  tema: z.string().min(1).max(200),
  situacion: z.string().max(300).optional(),
  // La conversacion libre de las lecciones ancla el tema a su leccion y unidad.
  // El modo llamada las deduce del contexto de progreso.
  tituloLeccion: z.string().min(1).max(200).optional(),
  unidadTitulo: z.string().min(1).max(200).optional(),
  // Solo el modo llamada envia el contexto de progreso (unidad y leccion
  // actual); la conversacion libre de las lecciones no lo usa.
  contexto: esquemaContextoLlamada.optional(),
})

export type SolicitudConversacion = z.infer<typeof esquemaSolicitudConversacion>

export const esquemaRespuestaConversacionIa: z.ZodType<RespuestaConversacion> = z.object({
  coreano: z.string().min(1),
  romanizacion: z.string().max(1000).optional(),
  traduccion: z.string().max(1000).optional(),
  correccion: z.string().optional(),
  pista: z.string().max(220).optional(),
})

export const esquemaContextoChat: z.ZodType<ContextoChat> = z.object({
  leccionSlug: z.string().min(1).max(200),
  tituloLeccion: z.string().min(1).max(200),
  unidadTitulo: z.string().min(1).max(200),
  nivel: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  tema: z.string().min(1).max(300).optional(),
  situacion: z.string().min(1).max(300).optional(),
  reglaNombre: z.string().min(1).max(200).optional(),
  reglaFormula: z.string().min(1).max(300).optional(),
  frases: z.array(z.string().min(1).max(200)).max(12).optional(),
  rol: z.string().min(1).max(300).optional(),
  objetivo: z.string().min(1).max(300).optional(),
  rubrica: z.array(z.string().min(1).max(300)).max(6).optional(),
  turnos: z.number().int().min(3).max(7).optional(),
})

export const esquemaMensajeChat: z.ZodType<MensajeConversacion> = z.object({
  rol: z.enum(['usuario', 'asistente']),
  coreano: z.string().min(1).max(1000),
  romanizacion: z.string().max(1000).optional(),
  traduccion: z.string().max(1000).optional(),
})

export const esquemaSolicitudChat = z.discriminatedUnion('accion', [
  z.object({
    accion: z.literal('iniciar'),
    contexto: esquemaContextoChat,
  }),
  z.object({
    accion: z.literal('responder'),
    contexto: esquemaContextoChat,
    historial: z.array(esquemaMensajeChat).min(1).max(20),
  }),
  z.object({
    accion: z.literal('evaluar'),
    contexto: esquemaContextoChat,
    historial: z.array(esquemaMensajeChat).min(1).max(20),
  }),
])

export type SolicitudChat = z.infer<typeof esquemaSolicitudChat>

export const esquemaEvaluacionChatIa: z.ZodType<ResultadoEvaluacionChatIa> = z.object({
  puntaje: z.number().int().min(0).max(100),
  feedback: z.string().min(1),
  resumen: z.string().optional(),
})

export const esquemaResultadoChatIa: z.ZodType<ResultadoChatIa> = z.object({
  aprobado: z.boolean(),
  puntaje: z.number().int().min(0).max(100),
  feedback: z.string().min(1),
  resumen: z.string().optional(),
})

export const esquemaRespuestaChatMensaje = z.object({
  mensaje: esquemaRespuestaConversacionIa,
  metadata: esquemaMetadataProveedorIa,
})

export const esquemaRespuestaLlamadaMensaje = z.object({
  mensaje: esquemaRespuestaConversacionIa,
  metadata: esquemaMetadataProveedorIa,
})

export const esquemaRespuestaChatEvaluacion = z.object({
  resultado: esquemaResultadoChatIa,
  metadata: esquemaMetadataProveedorIa,
  verificacion: z.string().uuid(),
})

export const esquemaRespuestaLlamadaEvaluacion = z.object({
  resultado: esquemaResultadoLlamadaIa,
  metadata: esquemaMetadataProveedorIa,
  verificacion: z.string().uuid(),
})

export const esquemaRespuestaCorreccion = z.object({
  resultado: esquemaResultadoCorreccionIa,
  metadata: esquemaMetadataProveedorIa,
})

export const esquemaRespuestaTest = z.object({
  resultado: esquemaResultadoTestIa,
  metadata: esquemaMetadataProveedorIa,
})

export const esquemaRespuestaConversacion = z.object({
  mensaje: esquemaRespuestaConversacionIa,
  metadata: esquemaMetadataProveedorIa,
})

export const esquemaRespuestaTranscripcion = z.object({
  texto: z.string(),
  latenciaMs: z.number().int().min(0).optional(),
  proveedor: z.enum(['groq', 'cohere']).optional(),
})

export const esquemaRespuestaProbar = z.object({
  ok: z.boolean(),
  proveedor: z.enum(['nvidia', 'gemini', 'groq', 'ling', 'deepseek']),
  latenciaMs: z.number().int().min(0),
  respuesta: z.string(),
})

export const esquemaResultadoDiagnosticoIa: z.ZodType<ResultadoDiagnosticoIa> = z.object({
  diagnostico: z.string().min(1),
  pista: z.string().min(1),
})

export const esquemaSolicitudDiagnostico = z.object({
  tipo: z.string().min(1).max(50),
  consigna: z.string().min(1).max(1000),
  objetivo: z.string().min(1).max(1000),
  respuesta: z.string().max(1000),
  explicacion: z.string().max(1000).optional(),
  nivel: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
})

export type SolicitudDiagnostico = z.infer<typeof esquemaSolicitudDiagnostico>

export const esquemaSolicitudExplicacion = z.object({
  tipo: z.string().min(1).max(50),
  consigna: z.string().min(1).max(1000),
  respuesta: z.string().max(1000),
  correccion: z.string().min(1).max(1000),
  explicacion: z.string().max(1000).optional(),
  pregunta: z.string().min(1).max(500),
  nivel: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
})

export type SolicitudExplicacion = z.infer<typeof esquemaSolicitudExplicacion>

export const esquemaResultadoExplicacionIa: z.ZodType<ResultadoExplicacionIa> = z.object({
  respuesta: z.string().min(1).max(1200),
})

export const esquemaRespuestaExplicacion = z.object({
  resultado: esquemaResultadoExplicacionIa,
  metadata: esquemaMetadataProveedorIa,
})

export const esquemaRespuestaDiagnostico = z.object({
  resultado: esquemaResultadoDiagnosticoIa,
  metadata: esquemaMetadataProveedorIa,
})
