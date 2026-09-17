import type { TagFormalidad } from './comun'

export type FaseLeccion =
  'presentacion' | 'reconocimiento' | 'escritura' | 'pronunciacion' | 'practica' | 'test'

export interface PayloadPresentacion {
  coreano: string
  romanizacion: string
  traduccion: string
  nota?: string
  formalidad?: TagFormalidad
  audioUrl?: string
}

export interface PayloadOpcionMultiple {
  coreano: string
  romanizacion?: string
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

export interface ParEmparejar {
  id: string
  coreano: string
  romanizacion?: string
  espanol: string
}

export interface PayloadEmparejar {
  pares: ParEmparejar[]
  explicacion?: string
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

export type ValorEjercicio = ValorOpcion | ValorOrden | ValorPares

export interface ResultadoEjercicio {
  correcto: boolean
  puntaje: number
  explicacion?: string
}
