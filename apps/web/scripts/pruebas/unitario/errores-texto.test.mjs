// Errores de texto libre del reto: normalizacion y conteo de veces.

import {
  construirFilasErrorTexto,
  normalizarTextoError,
} from '../../../lib/errores-texto-normalizacion.ts'
import { comprobarIgual, describir } from '../apoyo.mjs'

describir('Normalización del texto de los errores del reto')

comprobarIgual(
  normalizarTextoError('  저는   학생이에요  '),
  '저는 학생이에요',
  'los espacios de sobra se colapsan y el texto se recorta',
)
comprobarIgual(
  normalizarTextoError('안녕하세요\t반갑습니다\n'),
  '안녕하세요 반갑습니다',
  'tabuladores y saltos de línea cuentan como un espacio',
)
comprobarIgual(normalizarTextoError('Hola Mundo'), 'hola mundo', 'el latín se guarda en minúsculas')
comprobarIgual(
  normalizarTextoError('한국어'),
  '한국어',
  'el hangul se conserva tal cual, sin cambios de forma',
)
comprobarIgual(
  normalizarTextoError('ＡＢＣ'),
  'abc',
  'las formas de ancho completo se pliegan a su forma normal antes de bajar a minúsculas',
)
comprobarIgual(normalizarTextoError('   '), '', 'un texto de solo espacios queda vacío')

describir('Agrupación de respuestas falladas con sus veces')

const filas = construirFilasErrorTexto([
  { texto: '저는 학생이에요', correcto: false },
  { texto: '  저는   학생이에요 ', correcto: true },
  { texto: '저는  학생이에요', correcto: false },
  { texto: '학교에 가요', correcto: true },
  { texto: '밥을 먹어요', correcto: false },
  { texto: '   ', correcto: false },
])

comprobarIgual(
  filas,
  [
    { texto: '저는 학생이에요', veces: 2 },
    { texto: '밥을 먹어요', veces: 1 },
  ],
  'solo entran las falladas, la misma frase suma veces y las respuestas en blanco se descartan',
)
comprobarIgual(
  construirFilasErrorTexto([{ texto: '안녕', correcto: true }]),
  [],
  'un envío sin respuestas falladas no deja filas',
)
