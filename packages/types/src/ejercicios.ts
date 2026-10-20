import type { TagFormalidad } from './comun'
import type { EjemploGramatica } from './gramatica'

export type FaseLeccion =
  | 'presentacion'
  | 'gramatica'
  | 'reconocimiento'
  | 'lectura'
  | 'escritura'
  | 'pronunciacion'
  | 'practica'
  | 'test'

export interface PayloadPresentacion {
  coreano: string
  romanizacion: string
  traduccion: string
  nota?: string
  formalidad?: TagFormalidad
  audioUrl?: string
}

export type DireccionOpcionMultiple = 'ko-es' | 'es-ko'

export interface PayloadOpcionMultiple {
  coreano: string
  romanizacion?: string
  espanol?: string
  direccion?: DireccionOpcionMultiple
  opciones: string[]
  indiceCorrecto: number
  explicacion?: string
  audioUrl?: string
}

export type PayloadEscucharElegir = PayloadOpcionMultiple

export type PayloadLeerElegir = PayloadOpcionMultiple

export interface PayloadOrdenarPalabras {
  traduccion: string
  palabras: string[]
  oracionCorrecta: string
  explicacion?: string
  audioUrl?: string
}

export type ModoEmparejar = 'traduccion' | 'audio'

export interface ParEmparejar {
  id: string
  coreano: string
  romanizacion?: string
  espanol: string
  /**
   * Texto que se lee en voz alta en el modo audio del emparejar (por ejemplo 아
   * para la letra ㅏ). No es una URL: el resto de los payloads usa `audioUrl`
   * para eso. El esquema rechaza valores con esquema http.
   */
  audio?: string
}

export interface PayloadEmparejar {
  pares: ParEmparejar[]
  modo?: ModoEmparejar
  explicacion?: string
}

export interface PayloadEscribirCoreano {
  espanol: string
  coreano: string
  romanizacion?: string
  pista?: string
  explicacion?: string
}

export interface PayloadCompletarHueco {
  oracionConHueco: string
  traduccion: string
  respuesta: string
  alternativas?: string[]
  explicacion?: string
  audioUrl?: string
}

export interface PayloadPronunciar {
  coreano: string
  romanizacion: string
  traduccion: string
  audioUrl?: string
}

export type PayloadDictado = PayloadPronunciar

export interface AperturaConversacion {
  coreano: string
  romanizacion?: string
  traduccion: string
}

export interface PayloadConversacion {
  tema: string
  situacion?: string
  apertura: AperturaConversacion
  minimoIntercambios?: number
}

export type PayloadLlamada = PayloadConversacion

export interface PreguntaTestMixto {
  id: string
  enunciado: string
  tipo: 'elegir' | 'escribir'
  opciones?: string[]
  respuesta?: string
  explicacion?: string
}

export interface PayloadTestMixto {
  instrucciones?: string
  preguntas: PreguntaTestMixto[]
}

export interface PayloadConstruirOracion {
  reglaNombre: string
  reglaFormula: string
  contexto: string
  palabras: string[]
  oracionCorrecta: string
  explicacion?: string
}

export interface PayloadDetectarError {
  oracionConError: string
  traduccion: string
  reglaNombre: string
  reglaFormula: string
  correccion: string
  explicacion?: string
}

export interface PreguntaLectura {
  id: string
  enunciado: string
  opciones: string[]
  indiceCorrecto: number
  explicacion?: string
}

export interface PayloadLectura {
  titulo?: string
  texto: string
  traduccion?: string
  preguntas: PreguntaLectura[]
}

export interface PayloadHighlighter {
  texto: string
  traduccion: string
  /**
   * Fragmentos correctos que la persona debe resaltar dentro del texto. Cada
   * fragmento aparece una sola vez y no se solapa con otro.
   */
  fragmentos: string[]
  explicacion?: string
  audioUrl?: string
}

export interface AfirmacionVerdaderoFalso {
  id: string
  enunciado: string
  verdadero: boolean
  explicacion?: string
}

export interface PayloadVerdaderoFalso {
  instrucciones?: string
  afirmaciones: AfirmacionVerdaderoFalso[]
}

export interface PreguntaGramatica {
  id: string
  enunciado: string
  opciones: string[]
  indiceCorrecto: number
  explicacion?: string
}

export interface EnsenanzaGramatica {
  explicacion: string
  ejemplos: EjemploGramatica[]
  nota?: string
}

export interface PayloadGramatica {
  reglaNombre: string
  reglaFormula: string
  ensenanza: EnsenanzaGramatica
  preguntas: PreguntaGramatica[]
}

export interface ValorOpcion {
  tipo: 'opcion'
  indice: number
}

export interface ValorOrden {
  tipo: 'orden'
  palabras: string[]
}

export interface ValorPares {
  tipo: 'pares'
  coincidencias: string[]
  intentosFallidos: number
}

export interface ValorTexto {
  tipo: 'texto'
  texto: string
}

export interface ValorVoz {
  tipo: 'voz'
  transcripcion: string
}

export interface RespuestaTestMixto {
  preguntaId: string
  respuesta: string
}

export interface ValorTest {
  tipo: 'test'
  respuestas: RespuestaTestMixto[]
}

export interface ValorHighlighter {
  tipo: 'highlighter'
  seleccion: string[]
}

export interface RespuestaVerdaderoFalso {
  id: string
  valor: boolean
}

export interface ValorVerdaderoFalso {
  tipo: 'verdadero-falso'
  respuestas: RespuestaVerdaderoFalso[]
}

export type ValorEjercicio =
  | ValorOpcion
  | ValorOrden
  | ValorPares
  | ValorTexto
  | ValorVoz
  | ValorTest
  | ValorHighlighter
  | ValorVerdaderoFalso

export interface ResultadoEjercicio {
  correcto: boolean
  puntaje: number
  explicacion?: string
}

export type TipoHint = 'pista' | 'explicacion' | 'ejemplo' | 'regla'

export interface HintEjercicio {
  tipo: TipoHint
  texto: string
}
