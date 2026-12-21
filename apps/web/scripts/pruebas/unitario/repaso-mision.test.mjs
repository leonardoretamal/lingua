// Filtros de la misión diaria de repaso: únicos y solo puntajes verificados.

import { filtrarResultadosRepasoUnicos, resumenMisionRepaso } from '../../../lib/repaso-mision.ts'
import { comprobarIgual, describir } from '../apoyo.mjs'

describir('Resultados únicos de repaso')

const repetidos = [
  { ejercicioId: 'a', puntaje: 100 },
  { ejercicioId: 'b', puntaje: 50 },
  { ejercicioId: 'a', puntaje: 100 },
  { ejercicioId: 'b', puntaje: 50 },
]
comprobarIgual(
  filtrarResultadosRepasoUnicos(repetidos).map((resultado) => resultado.ejercicioId),
  ['a', 'b'],
  'un ejercicio repetido en el arreglo cuenta una sola vez',
)

describir('Misión diaria de repaso')

comprobarIgual(
  resumenMisionRepaso([
    { verificado: true, puntaje: 100 },
    { verificado: true, puntaje: 80 },
    { verificado: false, puntaje: 100 },
  ]),
  { respondidos: 2, promedio: 90 },
  'el promedio y el conteo solo usan respuestas verificadas en servidor',
)
comprobarIgual(
  resumenMisionRepaso([
    { verificado: false, puntaje: 100 },
    { verificado: false, puntaje: 100 },
  ]),
  { respondidos: 0, promedio: 0 },
  'las respuestas de IA con puntaje del cliente no cuentan para la misión',
)
comprobarIgual(
  resumenMisionRepaso([]),
  { respondidos: 0, promedio: 0 },
  'sin respuestas la misión queda en cero',
)
