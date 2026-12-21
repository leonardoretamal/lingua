// Consistencia del porcentaje de avance entre nivel, unidad y resumen general.

import {
  calcularPorcentajeAvance,
  formatearPorcentaje,
  resumirAvanceCurso,
} from '../../../lib/porcentaje-avance.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const unidadEjemplo = {
  id: 'unidad-1',
  slug: 'unidad-1',
  titulo: 'Unidad de ejemplo',
  descripcion: null,
  nivelCefr: 'A0',
  orden: 1,
  lecciones: [],
  completadas: 32,
  total: 62,
}

const nivelEjemplo = {
  id: 'nivel-a0',
  slug: 'a0',
  titulo: 'Nivel A0',
  nivelCefr: 'A0',
  unidades: [unidadEjemplo],
  leccionesCompletadas: 32,
  leccionesTotales: 62,
  estado: 'actual',
  esFuturo: false,
}

const resumenGeneral = {
  leccionesCompletadas: 32,
  leccionesTotales: 62,
}

describir('Mismos conteos en nivel, unidad y resumen general')

const porcentajeNivel = calcularPorcentajeAvance(
  nivelEjemplo.leccionesCompletadas,
  nivelEjemplo.leccionesTotales,
)
const porcentajeUnidad = calcularPorcentajeAvance(unidadEjemplo.completadas, unidadEjemplo.total)
const porcentajeGeneral = calcularPorcentajeAvance(
  resumenGeneral.leccionesCompletadas,
  resumenGeneral.leccionesTotales,
)

comprobarIgual(porcentajeNivel, 52, 'el nivel con 32 de 62 da 52')
comprobarIgual(porcentajeUnidad, porcentajeNivel, 'la unidad con los mismos conteos da igual')
comprobarIgual(porcentajeGeneral, porcentajeNivel, 'el resumen general da igual')

const textos = [
  formatearPorcentaje(porcentajeNivel),
  formatearPorcentaje(porcentajeUnidad),
  formatearPorcentaje(porcentajeGeneral),
]

comprobarIgual(textos, ['52%', '52%', '52%'], 'los tres textos coinciden en 52%')
comprobar(
  textos.every((texto) => !/\s/.test(texto)),
  'ningún texto de porcentaje lleva espacio',
)

describir('Agregación de unidades y niveles')

const unidades = [
  { completadas: 20, total: 32 },
  { completadas: 12, total: 30 },
]
const completadasUnidades = unidades.reduce((suma, unidad) => suma + unidad.completadas, 0)
const totalUnidades = unidades.reduce((suma, unidad) => suma + unidad.total, 0)
comprobarIgual(
  calcularPorcentajeAvance(completadasUnidades, totalUnidades),
  porcentajeNivel,
  'la suma de las unidades coincide con el porcentaje del nivel',
)

const niveles = [
  { leccionesCompletadas: 20, leccionesTotales: 32, esFuturo: false },
  { leccionesCompletadas: 12, leccionesTotales: 30, esFuturo: false },
  { leccionesCompletadas: 0, leccionesTotales: 0, esFuturo: true },
]
const nivelesConContenido = niveles.filter((nivel) => !nivel.esFuturo)
const completadasNiveles = nivelesConContenido.reduce(
  (suma, nivel) => suma + nivel.leccionesCompletadas,
  0,
)
const totalNiveles = nivelesConContenido.reduce((suma, nivel) => suma + nivel.leccionesTotales, 0)
const resumen = resumirAvanceCurso(niveles)
comprobarIgual(
  resumen.leccionesCompletadas,
  completadasNiveles,
  'el resumen suma las lecciones completadas de los niveles con contenido',
)
comprobarIgual(
  resumen.leccionesTotales,
  totalNiveles,
  'el resumen suma los totales de los niveles con contenido',
)
comprobarIgual(
  resumen.porcentaje,
  porcentajeGeneral,
  'el resumen general suma los niveles con contenido y coincide',
)

describir('Niveles futuros o sin contenido')

const nivelVacio = { leccionesCompletadas: 0, leccionesTotales: 0, esFuturo: true }
const porcentajeVacio = calcularPorcentajeAvance(
  nivelVacio.leccionesCompletadas,
  nivelVacio.leccionesTotales,
)
comprobarIgual(porcentajeVacio, 0, 'un nivel sin contenido da 0')
comprobarIgual(formatearPorcentaje(porcentajeVacio), '0%', 'su texto es 0% y no un valor raro')
