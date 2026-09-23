import type { FaseLeccion, TipoEjercicio } from '@lingua/types'

export const FASES_LECCION: FaseLeccion[] = [
  'presentacion',
  'reconocimiento',
  'lectura',
  'escritura',
  'pronunciacion',
  'practica',
  'test',
]

export const NOMBRES_FASE: Record<FaseLeccion, string> = {
  presentacion: 'Presentación',
  reconocimiento: 'Reconocimiento',
  lectura: 'Lectura',
  escritura: 'Escritura guiada',
  pronunciacion: 'Pronunciación',
  practica: 'Práctica libre',
  test: 'Test de lección',
}

export const FASE_POR_TIPO: Record<TipoEjercicio, FaseLeccion> = {
  presentacion: 'presentacion',
  'escuchar-elegir': 'reconocimiento',
  'leer-elegir': 'reconocimiento',
  emparejar: 'reconocimiento',
  lectura: 'lectura',
  'escribir-coreano': 'escritura',
  'completar-hueco': 'escritura',
  'ordenar-palabras': 'escritura',
  'construir-oracion': 'escritura',
  'detectar-error': 'escritura',
  pronunciar: 'pronunciacion',
  dictado: 'pronunciacion',
  conversacion: 'practica',
  'test-mixto': 'test',
}
