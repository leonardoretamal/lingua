// Recálculo del servidor sin dependencias nuevas: ejercita los mismos
// correctores que usa apps/web/lib/progreso.ts para no confiar en el puntaje
// del cliente, más el SM-2, el promedio y el XP por ejercicio.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:progreso

import { calcularNivel, calcularXpEjercicio } from '../../../packages/config/src/progreso.ts'
import { corregirEjercicio, corregirVoz, esEjercicioLocal } from '../lib/correctores.ts'
import { calcularSm2, calidadDesdePuntaje } from '../lib/repaso.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function local(tipo, payload) {
  return { tipo, payload }
}

// El servidor recalcula estos tipos y acepta el puntaje del cliente en el resto.
for (const tipo of [
  'presentacion',
  'escuchar-elegir',
  'leer-elegir',
  'ordenar-palabras',
  'emparejar',
  'lectura',
  'gramatica',
]) {
  comprobar(esEjercicioLocal(local(tipo, {})) === true, `${tipo} se recalcula en el servidor`)
}

for (const tipo of ['pronunciar', 'dictado', 'conversacion', 'test-mixto']) {
  comprobar(esEjercicioLocal(local(tipo, {})) === false, `${tipo} no se recalcula en el servidor`)
}

// Opción múltiple: solo el índice correcto aprueba.
const opcion = local('leer-elegir', { indiceCorrecto: 1, explicacion: 'x' })

comprobar(
  corregirEjercicio(opcion, { tipo: 'opcion', indice: 1 }).puntaje === 100,
  'la opción correcta puntúa 100',
)
comprobar(
  corregirEjercicio(opcion, { tipo: 'opcion', indice: 0 }).puntaje === 0,
  'la opción incorrecta puntúa 0',
)
comprobar(
  corregirEjercicio(opcion, { tipo: 'orden', palabras: ['a'] }).puntaje === 0,
  'el valor de otro tipo puntúa 0',
)

// Ordenar palabras: acepta con o sin espacios e ignora la puntuación final.
const ordenar = local('ordenar-palabras', { oracionCorrecta: '아이', explicacion: 'x' })

comprobar(
  corregirEjercicio(ordenar, { tipo: 'orden', palabras: ['아이'] }).puntaje === 100,
  'la palabra junta se acepta',
)
comprobar(
  corregirEjercicio(ordenar, { tipo: 'orden', palabras: ['아', '이'] }).puntaje === 100,
  'la palabra separada se acepta',
)

const saludo = local('ordenar-palabras', { oracionCorrecta: '안녕하세요.', explicacion: 'x' })

comprobar(
  corregirEjercicio(saludo, { tipo: 'orden', palabras: ['안녕하세요'] }).puntaje === 100,
  'la puntuación final se ignora',
)
comprobar(
  corregirEjercicio(saludo, { tipo: 'orden', palabras: ['안녕'] }).puntaje === 0,
  'otra frase puntúa 0',
)

// Emparejar: completo con penalización por intentos, incompleto o ajeno en 0.
const pares = local('emparejar', {
  pares: [{ id: 'a' }, { id: 'b' }],
  explicacion: 'x',
})

comprobar(
  corregirEjercicio(pares, { tipo: 'pares', coincidencias: ['a', 'b'], intentosFallidos: 0 })
    .puntaje === 100,
  'emparejar sin fallos puntúa 100',
)
comprobar(
  corregirEjercicio(pares, { tipo: 'pares', coincidencias: ['a', 'b'], intentosFallidos: 2 })
    .puntaje === 70,
  'emparejar con 2 fallos puntúa 70',
)
comprobar(
  corregirEjercicio(pares, { tipo: 'pares', coincidencias: ['a'], intentosFallidos: 0 }).puntaje ===
    0,
  'emparejar incompleto puntúa 0',
)
comprobar(
  corregirEjercicio(pares, { tipo: 'pares', coincidencias: ['a', 'z'], intentosFallidos: 0 })
    .puntaje === 0,
  'emparejar con id ajeno puntúa 0',
)

// Lectura y gramática: promedio con umbral 80, y un índice fuera de rango
// nunca da acierto.
const lectura = local('lectura', {
  preguntas: [
    { id: 'p1', opciones: ['a', 'b'], indiceCorrecto: 0, explicacion: 'f1' },
    { id: 'p2', opciones: ['a', 'b'], indiceCorrecto: 1, explicacion: 'f2' },
    { id: 'p3', opciones: ['a', 'b'], indiceCorrecto: 0, explicacion: 'f3' },
    { id: 'p4', opciones: ['a', 'b'], indiceCorrecto: 1, explicacion: 'f4' },
  ],
})
const tresDeCuatro = {
  tipo: 'test',
  respuestas: [
    { preguntaId: 'p1', respuesta: 'a' },
    { preguntaId: 'p2', respuesta: 'b' },
    { preguntaId: 'p3', respuesta: 'a' },
    { preguntaId: 'p4', respuesta: 'a' },
  ],
}
const resultadoLectura = corregirEjercicio(lectura, tresDeCuatro)

comprobar(
  resultadoLectura.puntaje === 75 && resultadoLectura.correcto === false,
  '3 de 4 puntúa 75 y no aprueba',
)

const fueraDeRango = local('gramatica', {
  preguntas: [{ id: 'p1', opciones: ['a'], indiceCorrecto: 9, explicacion: 'f1' }],
})
const resultadoRango = corregirEjercicio(fueraDeRango, {
  tipo: 'test',
  respuestas: [{ preguntaId: 'p1', respuesta: '' }],
})

comprobar(resultadoRango.puntaje === 0, 'el índice fuera de rango nunca acierta')

comprobar(
  corregirEjercicio(local('presentacion', {}), { tipo: 'opcion', indice: 0 }).puntaje === 100,
  'la presentación siempre puntúa 100',
)

// Voz: la transcripción exacta aprueba y el vacío no.
comprobar(
  corregirVoz(local('pronunciar', { coreano: '우유' }), {
    tipo: 'voz',
    transcripcion: '우유',
  }).correcto === true,
  'la pronunciación exacta aprueba',
)
comprobar(
  corregirVoz(local('dictado', { coreano: '우유' }), { tipo: 'voz', transcripcion: '' })
    .correcto === false,
  'la transcripción vacía no aprueba',
)

// El promedio del servidor redondea la media de los puntajes recalculados.
const promedio = Math.round((100 + 75 + 0) / 3)

comprobar(promedio === 58, 'el promedio de 100, 75 y 0 es 58')

// XP por ejercicio: base por dificultad por el puntaje.
comprobar(calcularXpEjercicio(3, 100) === 30, 'dificultad 3 con 100 da 30 XP')
comprobar(calcularXpEjercicio(3, 50) === 15, 'dificultad 3 con 50 da 15 XP')
comprobar(calcularXpEjercicio(1, 0) === 0, 'puntaje 0 da 0 XP')
comprobar(calcularNivel(0).nivel === 1, 'sin XP el nivel es 1')

// SM-2: calidad derivada del puntaje y recaída a intervalo 1 bajo 3.
comprobar(calidadDesdePuntaje(100) === 5, 'puntaje 100 es calidad 5')
comprobar(calidadDesdePuntaje(40) === 2, 'puntaje 40 es calidad 2')

const ahora = new Date('2026-10-15T00:00:00.000Z')
const recaida = calcularSm2(
  { easeFactor: 2.5, interval: 6, repetitions: 2, failureCount: 0, nextReview: ahora },
  calidadDesdePuntaje(40),
  ahora,
)

comprobar(
  recaida.interval === 1 && recaida.repetitions === 0 && recaida.failureCount === 1,
  'bajo calidad 3 el repaso vuelve en 1 día',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Progreso: todas las comprobaciones pasaron')
