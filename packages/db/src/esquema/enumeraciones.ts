import { pgEnum } from 'drizzle-orm/pg-core'

export const nivelCefr = pgEnum('nivel_cefr', ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'])

export const tipoEjercicio = pgEnum('tipo_ejercicio', [
  'presentacion',
  'escuchar-elegir',
  'escribir-coreano',
  'leer-elegir',
  'ordenar-palabras',
  'pronunciar',
  'completar-hueco',
  'conversacion',
  'emparejar',
  'dictado',
  'test-mixto',
  'construir-oracion',
  'detectar-error',
  'lectura',
  'gramatica',
  'llamada',
  'highlighter',
  'true-false',
])

export const formalidad = pgEnum('formalidad', ['formal', 'informal', 'a_mayor', 'a_amigo'])

export const estadoError = pgEnum('estado_error', ['pendiente', 'en_aprendizaje', 'resuelto'])

export const origenError = pgEnum('origen_error', ['leccion', 'repaso', 'prueba'])

export const proveedorIa = pgEnum('proveedor_ia', ['deepseek', 'gemini', 'groq', 'nvidia', 'ling'])
