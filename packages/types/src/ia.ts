import type { NivelCEFR, ProveedorIA } from './comun'

export interface MetadataProveedorIa {
  provider: ProveedorIA
  isFallback: boolean
  fallbackReason?: string
  latencyMs: number
  cacheHit?: boolean
  model?: string
  effort?: string
  inputTokens?: number
  outputTokens?: number
}

export type ProveedorChatLibre = 'nvidia' | 'gemini' | 'groq' | 'ling'

export type EsfuerzoChatLibre = 'rapido' | 'equilibrado' | 'profundo'

export interface BloqueCoreanoChatLibre {
  coreano: string
  romanizacion: string
  traduccion: string
}

export interface ResultadoCorreccionIa {
  isCorrect: boolean
  score: number
  feedback: string
  correction: string
  explanation?: string
  grammarRuleApplied?: string
  nextHint?: string
}

export interface ResultadoTestIaPregunta {
  id: string
  correcto: boolean
  puntaje: number
  feedback: string
}

export interface ResultadoTestIa {
  puntaje: number
  resumen: string
  preguntas: ResultadoTestIaPregunta[]
}

export interface MensajeConversacion {
  rol: 'usuario' | 'asistente'
  coreano: string
  romanizacion?: string
  traduccion?: string
}

export interface RespuestaConversacion {
  coreano: string
  romanizacion?: string
  traduccion?: string
  correccion?: string
  pista?: string
}

// Contexto de progreso que la IA recibe en el modo llamada para saber de que
// unidad y leccion viene la persona y elegir los temas de la conversacion.
// Incluye lo ya pasado para que la conversacion solo trate la leccion, la
// unidad y el nivel en curso y lo anterior ya visto, nunca contenido futuro.
export interface TemaPasadoLlamada {
  nivelCefr: NivelCEFR
  unidadTitulo: string
  temas: string[]
}

export interface ContextoLlamada {
  cursoTitulo: string
  nivelCefr: NivelCEFR
  unidadTitulo: string
  leccionTitulo: string
  temas: string[]
  temasPasados?: TemaPasadoLlamada[]
}

// Contexto de la leccion de llamada: el escenario nace del tema especifico de
// la leccion y de la unidad, igual que el chat deriva el suyo de su leccion.
export interface ContextoLlamadaLeccion {
  leccionSlug: string
  tituloLeccion: string
  unidadTitulo: string
  nivel: NivelCEFR
  tema: string
  situacion?: string
  frases?: string[]
  rol?: string
  objetivo?: string
  rubrica?: string[]
  turnos?: number
}

export interface ResultadoEvaluacionLlamadaIa {
  puntaje: number
  feedback: string
  resumen?: string
}

export interface ResultadoLlamadaIa {
  aprobado: boolean
  puntaje: number
  feedback: string
  resumen?: string
}

export interface ContextoChat {
  leccionSlug: string
  tituloLeccion: string
  unidadTitulo: string
  nivel: NivelCEFR
  tema?: string
  situacion?: string
  reglaNombre?: string
  reglaFormula?: string
  frases?: string[]
  rol?: string
  objetivo?: string
  rubrica?: string[]
  turnos?: number
}

export interface ResultadoEvaluacionChatIa {
  puntaje: number
  feedback: string
  resumen?: string
}

export interface ResultadoChatIa {
  aprobado: boolean
  puntaje: number
  feedback: string
  resumen?: string
}

export interface ResultadoDiarioIa {
  correction: string
  feedback: string
  score: number
  traduccion: string
  sugerencia?: string
}

export interface MensajeAclaracion {
  rol: 'usuario' | 'asistente'
  texto: string
  creadoEn: string
}

export interface ResultadoAclaracionIa {
  correccion: string
  explicacion: string
}

export interface ResultadoDiagnosticoIa {
  diagnostico: string
  pista: string
}

export interface ResultadoRetoIaOracion {
  indice: number
  correcto: boolean
  puntaje: number
  feedback: string
}

export interface ResultadoRetoIa {
  oraciones: ResultadoRetoIaOracion[]
  resumen: string
  puntaje: number
}

export interface SolicitudExplicacion {
  tipo: string
  consigna: string
  respuesta: string
  correccion: string
  explicacion?: string
  pregunta: string
  nivel: NivelCEFR
}

export interface ResultadoExplicacionIa {
  respuesta: string
}
