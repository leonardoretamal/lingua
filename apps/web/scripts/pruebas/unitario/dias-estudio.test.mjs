// Normalización y serialización de los días de estudio del plan semanal.

import {
  DIAS_ESTUDIO_POR_DEFECTO,
  normalizarDiasEstudio,
  serializarDiasEstudio,
} from '../../../lib/dias-estudio.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Normalización de días de estudio')

comprobarIgual(normalizarDiasEstudio(null), DIAS_ESTUDIO_POR_DEFECTO, 'null cae a todos los días')
comprobarIgual(
  normalizarDiasEstudio(undefined),
  DIAS_ESTUDIO_POR_DEFECTO,
  'undefined cae a todos los días',
)
comprobarIgual(
  normalizarDiasEstudio(''),
  DIAS_ESTUDIO_POR_DEFECTO,
  'una cadena vacía cae a todos los días',
)
comprobarIgual(normalizarDiasEstudio('1,3,5'), [1, 3, 5], 'conserva los días válidos')
comprobarIgual(normalizarDiasEstudio('3,3,1'), [1, 3], 'elimina duplicados y ordena')
comprobarIgual(
  normalizarDiasEstudio('1,9,0,abc,4'),
  [1, 4],
  'descarta fuera de rango, cero y texto, y conserva el resto',
)
comprobarIgual(normalizarDiasEstudio('2.5,3'), [3], 'descarta los números no enteros')
comprobarIgual(normalizarDiasEstudio('1,9'), [1], 'un día fuera de rango no invalida los demás')
comprobarIgual(
  normalizarDiasEstudio('9,0'),
  DIAS_ESTUDIO_POR_DEFECTO,
  'si todo es inválido vuelve a todos los días',
)
comprobarIgual(normalizarDiasEstudio(' 2 , 4 '), [2, 4], 'tolera espacios alrededor de cada día')

const copia = normalizarDiasEstudio(null)
copia.push(9)

comprobarIgual(
  normalizarDiasEstudio(null),
  [1, 2, 3, 4, 5, 6, 7],
  'el arreglo por defecto se entrega como copia y no se contamina',
)

describir('Serialización de días de estudio')

comprobarIgual(serializarDiasEstudio([7, 1, 1]), '1,7', 'ordena y elimina duplicados al serializar')
comprobarIgual(
  serializarDiasEstudio([]),
  '1,2,3,4,5,6,7',
  'un arreglo vacío se serializa como todos los días',
)
comprobar(
  serializarDiasEstudio([3, 4]) === normalizarDiasEstudio('3,4').join(','),
  'serializar y normalizar coinciden para el mismo conjunto',
)
