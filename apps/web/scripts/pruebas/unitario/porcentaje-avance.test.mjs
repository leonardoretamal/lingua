// Cálculo y formato del porcentaje de avance compartido por nivel, unidad y panel.

import { calcularPorcentajeAvance, formatearPorcentaje } from '../../../lib/porcentaje-avance.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Cálculo del porcentaje de avance')

comprobarIgual(calcularPorcentajeAvance(0, 10), 0, 'sin lecciones completadas da 0')
comprobarIgual(calcularPorcentajeAvance(5, 10), 50, 'la mitad da 50')
comprobarIgual(calcularPorcentajeAvance(10, 10), 100, 'todo completo da 100')
comprobarIgual(calcularPorcentajeAvance(32, 62), 52, '32 de 62 redondea a 52')
comprobarIgual(calcularPorcentajeAvance(1, 3), 33, 'un tercio redondea a 33')
comprobarIgual(calcularPorcentajeAvance(2, 3), 67, 'dos tercios redondean a 67')
comprobarIgual(calcularPorcentajeAvance(1, 8), 13, '12.5 redondea hacia arriba a 13')
comprobarIgual(
  calcularPorcentajeAvance(199, 200),
  99,
  'faltando una lección de 200 nunca se muestra 100%',
)
comprobarIgual(
  calcularPorcentajeAvance(200, 201),
  99,
  'faltando una lección de 201 nunca se muestra 100%',
)
comprobar(Number.isInteger(calcularPorcentajeAvance(7, 9)), 'el resultado siempre es un entero')

comprobarIgual(calcularPorcentajeAvance(0, 0), 0, 'sin total da 0')
comprobarIgual(calcularPorcentajeAvance(5, 0), 0, 'total cero da 0')
comprobarIgual(calcularPorcentajeAvance(5, -1), 0, 'total negativo da 0')
comprobarIgual(calcularPorcentajeAvance(-3, 10), 0, 'completadas negativas se acotan a 0')
comprobarIgual(
  calcularPorcentajeAvance(15, 10),
  100,
  'completadas mayores al total se acotan a 100',
)
comprobarIgual(calcularPorcentajeAvance(Number.NaN, 10), 0, 'completadas NaN dan 0')
comprobarIgual(calcularPorcentajeAvance(5, Number.NaN), 0, 'total NaN da 0')
comprobarIgual(
  calcularPorcentajeAvance(Number.POSITIVE_INFINITY, 10),
  0,
  'completadas infinitas dan 0',
)
comprobarIgual(calcularPorcentajeAvance(5, Number.POSITIVE_INFINITY), 0, 'total infinito da 0')
comprobarIgual(
  calcularPorcentajeAvance(Number.NEGATIVE_INFINITY, 10),
  0,
  'completadas menos infinito dan 0',
)

describir('Formato del porcentaje')

comprobarIgual(formatearPorcentaje(0), '0%', 'cero se escribe 0%')
comprobarIgual(formatearPorcentaje(52), '52%', '52 se escribe 52% sin espacio')
comprobarIgual(formatearPorcentaje(100), '100%', '100 se escribe 100%')
comprobarIgual(formatearPorcentaje(49.5), '50%', 'redondea decimales al entero más cercano')
comprobarIgual(formatearPorcentaje(-5), '0%', 'valores negativos se acotan a 0%')
comprobarIgual(formatearPorcentaje(120), '100%', 'valores mayores a 100 se acotan a 100%')
comprobarIgual(formatearPorcentaje(100.6), '100%', 'el redondeo no pasa de 100')
comprobarIgual(formatearPorcentaje(Number.NaN), '0%', 'NaN se escribe 0%')
comprobarIgual(formatearPorcentaje(Number.POSITIVE_INFINITY), '0%', 'infinito se escribe 0%')
comprobar(!formatearPorcentaje(52).includes(' '), 'el formato no lleva espacio')
