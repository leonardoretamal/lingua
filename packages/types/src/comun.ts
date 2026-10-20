export type NivelCEFR = 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'

export type NivelTOPIK = 1 | 2 | 3 | 4 | 5 | 6

export type CodigoIdioma = 'es' | 'ko' | 'ja' | 'pt'

export type ProveedorIA = 'nvidia' | 'gemini' | 'groq' | 'ling' | 'deepseek'

export type EstadoCarga = 'inactivo' | 'cargando' | 'exito' | 'error'

export type TipoEjercicio =
  | 'presentacion'
  | 'escuchar-elegir'
  | 'escribir-coreano'
  | 'leer-elegir'
  | 'ordenar-palabras'
  | 'pronunciar'
  | 'completar-hueco'
  | 'conversacion'
  | 'emparejar'
  | 'dictado'
  | 'test-mixto'
  | 'construir-oracion'
  | 'detectar-error'
  | 'lectura'
  | 'gramatica'
  | 'llamada'
  | 'highlighter'
  | 'true-false'

export const TIPOS_LECCION = [
  'estandar',
  'prueba-nivel',
  'prueba-unidad',
  'gramatica',
  'chat',
  'llamada',
] as const

export type TipoLeccion = (typeof TIPOS_LECCION)[number]

// Cada leccion declara una sola intencion pedagogica, como en Busuu: no
// mezcla vocabulario, gramatica y produccion en la misma pantalla.
export const INTENCIONES_LECCION = [
  'vocabulario',
  'gramatica',
  'produccion',
  'fluidez',
  'prueba',
] as const

export type IntencionLeccion = (typeof INTENCIONES_LECCION)[number]

export const ETIQUETAS_INTENCION: Record<IntencionLeccion, string> = {
  vocabulario: 'Vocabulario',
  gramatica: 'Gramática',
  produccion: 'Producción',
  fluidez: 'Fluidez',
  prueba: 'Prueba',
}

export type TagFormalidad = 'formal' | 'informal' | 'a-un-mayor' | 'a-un-amigo'
