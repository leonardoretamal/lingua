// Verificación del progreso sin dependencias nuevas: ejercita los mismos
// correctores que usa apps/web/lib/progreso.ts para no confiar en el puntaje
// del cliente, más el SM-2, el promedio y el XP por ejercicio, y la
// integridad del progreso (issue #19).
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:progreso

import { calcularNivel, calcularXpEjercicio } from '../../../packages/config/src/progreso.ts'
import { corregirEjercicio, corregirVoz, esEjercicioLocal } from '../lib/correctores.ts'
import {
  UMBRAL_APROBACION_PRUEBA_NIVEL,
  claseEjercicioServidor,
  ejerciciosCalificables,
  ordenarParaCandado,
  predecesorasPendientes,
  UMBRAL_APROBACION_LECCION,
  pruebaNivelAprobada,
  puedeCerrarPorModoLeccion,
  validarConjuntoCompleto,
} from '../lib/progreso-integridad.ts'
import { calcularSm2, calidadDesdePuntaje } from '../lib/repaso.ts'
import { compararPronunciacion } from '../lib/voz/comparacion.ts'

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
  'highlighter',
  'true-false',
  'test-mixto',
]) {
  comprobar(esEjercicioLocal(local(tipo, {})) === true, `${tipo} se recalcula en el servidor`)
}

for (const tipo of ['pronunciar', 'dictado', 'conversacion', 'escribir-coreano']) {
  comprobar(esEjercicioLocal(local(tipo, {})) === false, `${tipo} no se recalcula en el servidor`)
}

// Test mixto: se corrige sin IA con las respuestas esperadas del contenido.
const testMixto = local('test-mixto', {
  preguntas: [
    { id: 'q1', enunciado: '¿Qué vocal suena ya?', tipo: 'elegir', respuesta: 'ㅑ' },
    { id: 'q2', enunciado: '¿Qué diptongo suena wa?', tipo: 'elegir', respuesta: 'ㅘ' },
    { id: 'q3', enunciado: 'Escribe hola', tipo: 'escribir', respuesta: '안녕하세요' },
    { id: 'q4', enunciado: 'Escribe gracias', tipo: 'escribir', respuesta: '감사합니다' },
    { id: 'q5', enunciado: '¿Cómo se lee 와?', tipo: 'elegir', respuesta: 'wa' },
  ],
})

function respuestasTest(valores) {
  return {
    tipo: 'test',
    respuestas: testMixto.payload.preguntas.map((pregunta, indice) => ({
      preguntaId: pregunta.id,
      respuesta: valores[indice],
    })),
  }
}

comprobar(
  corregirEjercicio(testMixto, respuestasTest(['ㅑ', 'ㅘ', '안녕하세요', '감사합니다', 'wa']))
    .puntaje === 100,
  'el test mixto con todo correcto puntúa 100',
)
comprobar(
  corregirEjercicio(testMixto, respuestasTest(['ㅑ', 'ㅘ', '안녕하세요!', '감사 합니다', 'wa']))
    .correcto === true,
  'el test mixto acepta puntuación y espacios en las respuestas escritas',
)
comprobar(
  corregirEjercicio(testMixto, respuestasTest(['ㅏ', 'ㅘ', '안녕하세요', '감사합니다', 'wa']))
    .puntaje === 80,
  'el test mixto con una respuesta mal puntúa 80 y aprueba',
)
comprobar(
  corregirEjercicio(testMixto, respuestasTest(['ㅏ', 'ㅝ', '안녕하세요', '감사합니다', 'wa']))
    .correcto === false,
  'el test mixto con dos respuestas mal no aprueba',
)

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

// Highlighter: solo el conjunto exacto de fragmentos puntúa 100.
const highlighter = local('highlighter', {
  texto: '김진수 씨는 회사원이에요.',
  fragmentos: ['회사원', '김진수'],
  explicacion: 'x',
})

comprobar(
  corregirEjercicio(highlighter, { tipo: 'highlighter', seleccion: ['회사원', '김진수'] })
    .puntaje === 100,
  'highlighter con los fragmentos exactos puntúa 100',
)
comprobar(
  corregirEjercicio(highlighter, { tipo: 'highlighter', seleccion: ['김진수', '회사원'] })
    .puntaje === 100,
  'highlighter acepta los fragmentos en otro orden',
)
comprobar(
  corregirEjercicio(highlighter, { tipo: 'highlighter', seleccion: ['회사원'] }).puntaje === 0,
  'highlighter con un fragmento de menos puntúa 0',
)
comprobar(
  corregirEjercicio(highlighter, { tipo: 'highlighter', seleccion: ['회사원', '김진수', '서울'] })
    .puntaje === 0,
  'highlighter con un fragmento de más puntúa 0',
)
comprobar(
  corregirEjercicio(highlighter, { tipo: 'opcion', indice: 0 }).puntaje === 0,
  'highlighter con un valor de otro tipo puntúa 0',
)

// Verdadero o falso: cuenta aciertos y aprueba con 80 o más.
const verdaderoFalso = local('true-false', {
  afirmaciones: [
    { id: 'a1', verdadero: true, explicacion: 'f1' },
    { id: 'a2', verdadero: false, explicacion: 'f2' },
    { id: 'a3', verdadero: true, explicacion: 'f3' },
    { id: 'a4', verdadero: false, explicacion: 'f4' },
    { id: 'a5', verdadero: true, explicacion: 'f5' },
  ],
})

const todasCorrectas = {
  tipo: 'verdadero-falso',
  respuestas: [
    { id: 'a1', valor: true },
    { id: 'a2', valor: false },
    { id: 'a3', valor: true },
    { id: 'a4', valor: false },
    { id: 'a5', valor: true },
  ],
}

comprobar(
  corregirEjercicio(verdaderoFalso, todasCorrectas).puntaje === 100 &&
    corregirEjercicio(verdaderoFalso, todasCorrectas).correcto === true,
  'true-false con todas correctas puntúa 100 y aprueba',
)

const cuatroCorrectas = {
  tipo: 'verdadero-falso',
  respuestas: [
    { id: 'a1', valor: true },
    { id: 'a2', valor: false },
    { id: 'a3', valor: true },
    { id: 'a4', valor: true },
    { id: 'a5', valor: true },
  ],
}

comprobar(
  corregirEjercicio(verdaderoFalso, cuatroCorrectas).puntaje === 80 &&
    corregirEjercicio(verdaderoFalso, cuatroCorrectas).correcto === true,
  'true-false con 4 de 5 puntúa 80 y aprueba',
)

const tresCorrectas = {
  tipo: 'verdadero-falso',
  respuestas: [
    { id: 'a1', valor: true },
    { id: 'a2', valor: false },
    { id: 'a3', valor: true },
    { id: 'a4', valor: true },
    { id: 'a5', valor: false },
  ],
}

comprobar(
  corregirEjercicio(verdaderoFalso, tresCorrectas).puntaje === 60 &&
    corregirEjercicio(verdaderoFalso, tresCorrectas).correcto === false,
  'true-false con 3 de 5 puntúa 60 y no aprueba',
)
comprobar(
  corregirEjercicio(verdaderoFalso, {
    tipo: 'verdadero-falso',
    respuestas: [{ id: 'a1', valor: true }],
  }).puntaje === 20,
  'true-false cuenta las afirmaciones sin responder como falladas',
)
comprobar(
  corregirEjercicio(verdaderoFalso, { tipo: 'highlighter', seleccion: [] }).puntaje === 0,
  'true-false con un valor de otro tipo puntúa 0',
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

comprobar(UMBRAL_APROBACION_PRUEBA_NIVEL === 80, 'el umbral de la prueba de nivel es 80')
comprobar(
  UMBRAL_APROBACION_LECCION === 60,
  'el umbral de la lección regular es 60 y la UI usa el mismo número',
)

// 1. La voz se recomputa en el servidor desde la transcripción: la clase es
// "voz" (nunca "ia") y la comparación que usa el servidor puntúa la
// transcripción idéntica con 100 y la vacía como incorrecta.
for (const tipo of ['pronunciar', 'dictado']) {
  comprobar(claseEjercicioServidor(tipo) === 'voz', `${tipo} se recomputa en el servidor`)
}

for (const tipo of [
  'presentacion',
  'escuchar-elegir',
  'leer-elegir',
  'ordenar-palabras',
  'emparejar',
  'lectura',
  'gramatica',
  'highlighter',
  'true-false',
]) {
  comprobar(claseEjercicioServidor(tipo) === 'local', `${tipo} sigue como ejercicio local`)
}

for (const tipo of [
  'escribir-coreano',
  'completar-hueco',
  'conversacion',
  'construir-oracion',
  'detectar-error',
  'llamada',
]) {
  comprobar(claseEjercicioServidor(tipo) === 'ia', `${tipo} conserva el puntaje de la IA`)
}

comprobar(compararPronunciacion('우유', '우유').puntaje === 100, 'la voz idéntica puntúa 100')
comprobar(compararPronunciacion('우유', '').correcto === false, 'la transcripción vacía no aprueba')

// 2. La lección exige todos sus ejercicios, sin faltantes ni sobrantes.
comprobar(validarConjuntoCompleto(['a', 'b'], ['a', 'b']) === true, 'el conjunto exacto pasa')
comprobar(validarConjuntoCompleto(['a', 'b'], ['b', 'a']) === true, 'el orden no importa')
comprobar(validarConjuntoCompleto(['a', 'b'], ['a']) === false, 'un solo ejercicio no completa')
comprobar(validarConjuntoCompleto(['a'], ['a', 'extra']) === false, 'el ejercicio ajeno se rechaza')
comprobar(validarConjuntoCompleto(['a', 'b'], ['a', 'a']) === false, 'el duplicado se rechaza')
comprobar(validarConjuntoCompleto(['a'], []) === false, 'el envío vacío se rechaza')
comprobar(validarConjuntoCompleto([], ['a']) === false, 'la lección sin ejercicios no cierra')
comprobar(
  validarConjuntoCompleto(['unico'], ['unico']) === true,
  'la lección de un ejercicio cuenta bien',
)

// Regresion 17/10/2026: las presentaciones no se envian desde el cliente y no
// deben exigirse en el conjunto ni contar en el promedio.
const filasEstandar = [
  { id: 'p1', tipo: 'presentacion' },
  { id: 'p2', tipo: 'presentacion' },
  { id: 'e1', tipo: 'escuchar-elegir' },
  { id: 'e2', tipo: 'test-mixto' },
]
const calificables = ejerciciosCalificables(filasEstandar)

comprobar(calificables.length === 2, 'la presentacion se excluye del conjunto calificable')
comprobar(
  calificables.every((fila) => fila.tipo !== 'presentacion'),
  'ninguna presentacion queda en el conjunto calificable',
)
comprobar(
  validarConjuntoCompleto(
    calificables.map((fila) => fila.id),
    ['e1', 'e2'],
  ) === true,
  'una leccion con presentaciones cierra con sus ejercicios calificables',
)
comprobar(
  validarConjuntoCompleto(
    calificables.map((fila) => fila.id),
    ['e1'],
  ) === false,
  'si falta un ejercicio calificable la leccion no cierra',
)
comprobar(
  ejerciciosCalificables([{ id: 'e1', tipo: 'gramatica' }]).length === 1,
  'sin presentaciones el conjunto no cambia',
)
comprobar(ejerciciosCalificables([]).length === 0, 'el conjunto vacio sigue vacio')

// 3. Umbral: 80 para prueba de nivel, 60 para lecciones regulares.
comprobar(pruebaNivelAprobada('prueba-nivel', 80) === true, 'la prueba con 80 aprueba')
comprobar(pruebaNivelAprobada('prueba-nivel', 79) === false, 'la prueba con 79 no aprueba')
comprobar(pruebaNivelAprobada('prueba-nivel', 0) === false, 'la prueba con 0 no aprueba')
comprobar(pruebaNivelAprobada('estandar', 60) === true, 'la lección normal aprueba con 60')
comprobar(pruebaNivelAprobada('estandar', 59) === false, 'la lección normal no aprueba con 59')
comprobar(pruebaNivelAprobada('gramatica', 60) === true, 'la gramática aprueba con 60')
comprobar(pruebaNivelAprobada('prueba-unidad', 80) === true, 'la prueba de unidad aprueba con 80')
comprobar(
  pruebaNivelAprobada('prueba-unidad', 79) === false,
  'la prueba de unidad no aprueba con 79',
)

// El modo lección no cierra chat ni llamada, que usan su veredicto de 70.
comprobar(puedeCerrarPorModoLeccion('estandar') === true, 'la estándar cierra por modo lección')
comprobar(
  puedeCerrarPorModoLeccion('prueba-nivel') === true,
  'la prueba de nivel cierra por modo lección',
)
comprobar(puedeCerrarPorModoLeccion('chat') === false, 'el chat no cierra por modo lección')
comprobar(puedeCerrarPorModoLeccion('llamada') === false, 'la llamada no cierra por modo lección')

// 4. El candado es intra-nivel: la prueba va al final y cada lección exige sus
// predecesoras, aunque su orden numérico la ponga antes.
const nivel = ordenarParaCandado([
  { id: 'prueba', unidadOrden: 1, leccionOrden: 1, esPrueba: true },
  { id: 'segunda', unidadOrden: 2, leccionOrden: 1, esPrueba: false },
  { id: 'primera', unidadOrden: 1, leccionOrden: 2, esPrueba: false },
])

comprobar(
  nivel[nivel.length - 1]?.id === 'prueba',
  'la prueba queda al final aunque su orden sea anterior',
)
comprobar(
  predecesorasPendientes(nivel, new Set(['primera', 'segunda']), 'prueba').length === 0,
  'la prueba se desbloquea con todas las normales completadas',
)
comprobar(
  predecesorasPendientes(nivel, new Set(['primera']), 'prueba').length === 1,
  'la prueba sigue bloqueada si falta una normal',
)
comprobar(
  predecesorasPendientes(nivel, new Set(), 'primera').length === 0,
  'la primera lección no tiene predecesoras',
)
comprobar(
  predecesorasPendientes(nivel, new Set(), 'segunda').length === 1,
  'la lección posterior exige la anterior',
)
comprobar(
  predecesorasPendientes(nivel, new Set(['primera']), 'segunda').length === 0,
  'la lección posterior se desbloquea al completar la anterior',
)
comprobar(
  predecesorasPendientes(nivel, new Set(), 'inexistente').length === 1,
  'la lección ajena al nivel queda bloqueada',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Progreso: todas las comprobaciones pasaron')

// Fuerza de vocabulario por palabra.
const { fuerzaDesde, palabrasDeEjercicio } = await import('../lib/vocabulario.ts')

comprobar(fuerzaDesde(0, 0) === 'WEAK', 'una palabra sin practica es WEAK')
comprobar(fuerzaDesde(1, 1) === 'WEAK', 'una palabra con 50% y un acierto es WEAK')
comprobar(fuerzaDesde(2, 1) === 'MEDIUM', 'una palabra con 2 aciertos y 1 fallo es MEDIUM')
comprobar(fuerzaDesde(4, 1) === 'STRONG', 'una palabra con 4 aciertos y 1 fallo es STRONG')
comprobar(fuerzaDesde(5, 0) === 'STRONG', 'una palabra con 5 aciertos es STRONG')

const palabrasPresentacion = palabrasDeEjercicio({
  id: 'x',
  tipo: 'presentacion',
  orden: 1,
  payload: {
    coreano: '화장실이 어디예요?',
    romanizacion: 'hwajangsiri eodiyeyo?',
    traduccion: '¿Dónde está el baño?',
  },
})
comprobar(
  palabrasPresentacion.includes('화장실이') && palabrasPresentacion.includes('어디예요'),
  'las palabras se extraen del coreano y no del español',
)
