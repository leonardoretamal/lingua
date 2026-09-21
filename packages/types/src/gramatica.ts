export interface EjemploGramatica {
  coreano: string
  romanizacion: string
  traduccion: string
  audioUrl?: string
}

export interface ReglaGramatical {
  nombre: string
  formula: string
  ejemplos: EjemploGramatica[]
  excepciones: string[]
  comparacionEs?: string
  comparacionEn?: string
  comparacionZh?: string
  ejemplosAvanzados?: EjemploGramatica[]
  etimologia?: string
}
