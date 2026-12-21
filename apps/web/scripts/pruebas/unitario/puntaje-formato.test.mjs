// Formato de puntajes como porcentaje entero de 0 a 100.

import { esPuntajePerfecto, formatearPuntajePorcentaje } from '../../../lib/puntaje-formato.ts'
import { comprobarIgual, describir } from '../apoyo.mjs'

describir('Formato de puntaje como porcentaje')

comprobarIgual(formatearPuntajePorcentaje(100), '100%', '100 se muestra como 100%')
comprobarIgual(formatearPuntajePorcentaje(88), '88%', '88 se muestra como 88%')
comprobarIgual(formatearPuntajePorcentaje(0), '0%', '0 se muestra como 0%')
comprobarIgual(formatearPuntajePorcentaje(null), null, 'null no tiene formato')
comprobarIgual(formatearPuntajePorcentaje(undefined), null, 'undefined no tiene formato')
comprobarIgual(formatearPuntajePorcentaje(Number.NaN), null, 'NaN no tiene formato')
comprobarIgual(
  formatearPuntajePorcentaje(Number.POSITIVE_INFINITY),
  null,
  'un valor infinito no tiene formato',
)

describir('Acotado y redondeo')

comprobarIgual(formatearPuntajePorcentaje(150), '100%', 'un puntaje mayor a 100 se acota a 100%')
comprobarIgual(formatearPuntajePorcentaje(-10), '0%', 'un puntaje negativo se acota a 0%')
comprobarIgual(formatearPuntajePorcentaje(87.6), '88%', '87.6 redondea a 88%')
comprobarIgual(formatearPuntajePorcentaje(87.4), '87%', '87.4 redondea a 87%')
comprobarIgual(formatearPuntajePorcentaje(100.4), '100%', '100.4 queda en 100%')

describir('Detección de puntaje perfecto')

comprobarIgual(esPuntajePerfecto(100), true, '100 es perfecto')
comprobarIgual(esPuntajePerfecto(120), true, 'un valor por encima de 100 es perfecto')
comprobarIgual(esPuntajePerfecto(99), false, '99 no es perfecto')
comprobarIgual(esPuntajePerfecto(99.9), false, '99.9 no es perfecto')
comprobarIgual(esPuntajePerfecto(0), false, '0 no es perfecto')
comprobarIgual(esPuntajePerfecto(null), false, 'null no es perfecto')
comprobarIgual(esPuntajePerfecto(undefined), false, 'undefined no es perfecto')
comprobarIgual(esPuntajePerfecto(Number.NaN), false, 'NaN no es perfecto')
