import type { FaseLeccion, TipoEjercicio } from '@lingua/types'

export const FASES_LECCION: FaseLeccion[] = [
  'presentacion',
  'gramatica',
  'reconocimiento',
  'lectura',
  'escritura',
  'pronunciacion',
  'practica',
  'test',
]

export const NOMBRES_FASE: Record<FaseLeccion, string> = {
  presentacion: 'Presentación',
  gramatica: 'Gramática',
  reconocimiento: 'Reconocimiento',
  lectura: 'Lectura',
  escritura: 'Escritura guiada',
  pronunciacion: 'Pronunciación',
  practica: 'Práctica libre',
  test: 'Test de lección',
}

export const FASE_POR_TIPO: Record<TipoEjercicio, FaseLeccion> = {
  presentacion: 'presentacion',
  gramatica: 'gramatica',
  'escuchar-elegir': 'reconocimiento',
  'leer-elegir': 'reconocimiento',
  emparejar: 'reconocimiento',
  lectura: 'lectura',
  highlighter: 'lectura',
  'true-false': 'reconocimiento',
  'escribir-coreano': 'escritura',
  'completar-hueco': 'escritura',
  'ordenar-palabras': 'escritura',
  'construir-oracion': 'escritura',
  'detectar-error': 'escritura',
  pronunciar: 'pronunciacion',
  dictado: 'pronunciacion',
  conversacion: 'practica',
  llamada: 'practica',
  'test-mixto': 'test',
}
