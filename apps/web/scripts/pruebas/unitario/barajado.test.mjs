// Barajado determinista por semilla, que solo se probaba de forma indirecta.

import { barajar } from '../../../lib/barajado.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Barajado con semilla')

comprobarIgual(barajar([], 'semilla'), [], 'un arreglo vacío devuelve otro arreglo vacío')
comprobarIgual(barajar(['único'], 'semilla'), ['único'], 'un solo elemento conserva su lugar')

const original = [1, 2, 3, 4, 5, 6, 7, 8]
const primera = barajar(original, 'semilla-a')
const repetida = barajar(original, 'semilla-a')
const otra = barajar(original, 'semilla-b')

comprobarIgual(primera, repetida, 'la misma semilla produce el mismo orden')
comprobar(
  primera.join(',') !== otra.join(','),
  'otra semilla produce un orden distinto en esta lista',
)
comprobarIgual(
  [...primera].sort((a, b) => a - b),
  original,
  'el resultado conserva todos los elementos',
)
comprobarIgual(original, [1, 2, 3, 4, 5, 6, 7, 8], 'el arreglo de entrada no se modifica')

const conDuplicados = barajar(['x', 'x', 'y'], 'semilla')
comprobarIgual(
  conDuplicados.filter((valor) => valor === 'x').length,
  2,
  'los duplicados se conservan',
)
comprobarIgual(conDuplicados.length, 3, 'el resultado no pierde elementos duplicados')
