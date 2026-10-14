import type { NivelCEFR, ProveedorIA } from './comun'

export interface MetadataProveedorIa {
  provider: ProveedorIA
  isFallback: boolean
  fallbackReason?: string
  latencyMs: number
  cacheHit?: boolean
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
  romanizacion: string
  traduccion: string
  correccion?: string
}

// Contexto de progreso que la IA recibe en el modo llamada para saber de que
// unidad y leccion viene la persona y elegir los temas de la conversacion.
export interface ContextoLlamada {
  cursoTitulo: string
  nivelCefr: NivelCEFR
  unidadTitulo: string
  leccionTitulo: string
  temas: string[]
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
