export const VISTAS_GRAMATICA = ['gramatica', 'numeros', 'alfabeto'] as const

export type VistaGramatica = (typeof VISTAS_GRAMATICA)[number]

export const ETIQUETAS_VISTA: Record<VistaGramatica, string> = {
  gramatica: 'Gramática',
  numeros: 'Números',
  alfabeto: 'Alfabeto',
}
