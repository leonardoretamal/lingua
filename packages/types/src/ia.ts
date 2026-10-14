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

export interface ContextoChat {
  tituloLeccion: string
  unidadTitulo: string
  nivel: NivelCEFR
  reglaNombre?: string
  reglaFormula?: string
  frases?: string[]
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
