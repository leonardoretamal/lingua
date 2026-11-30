// Ramas de los correctores locales que test:progreso y test:texto-guiado no
// ejercitaban: duplicados, orden, listas vacías y mensajes de respaldo.

import { corregirEjercicio, esEjercicioVoz } from '../../../lib/correctores.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

function ejercicio(tipo, payload) {
  return { tipo, payload }
}

describir('Clasificación de ejercicios')

comprobar(esEjercicioVoz(ejercicio('pronunciar', {})), 'pronunciar es un ejercicio de voz')
comprobar(esEjercicioVoz(ejercicio('dictado', {})), 'dictado es un ejercicio de voz')
comprobar(!esEjercicioVoz(ejercicio('lectura', {})), 'lectura no es un ejercicio de voz')

describir('Emparejar')

const pares = ejercicio('emparejar', { pares: [{ id: 'a' }, { id: 'b' }] })

comprobarIgual(
  corregirEjercicio(pares, { tipo: 'pares', coincidencias: ['a', 'a'], intentosFallidos: 0 })
    .puntaje,
  0,
  'una coincidencia repetida no completa el emparejar',
)
comprobarIgual(
  corregirEjercicio(pares, { tipo: 'pares', coincidencias: ['a', 'b'], intentosFallidos: 6 })
    .puntaje,
  50,
  'la penalización por intentos no baja el emparejar de 50',
)

describir('Ordenar palabras')

const ordenar = ejercicio('ordenar-palabras', {
  oracionCorrecta: '저는 밥을 먹어요',
  explicacion: 'x',
})

comprobarIgual(
  corregirEjercicio(ordenar, { tipo: 'orden', palabras: ['먹어요', '밥을', '저는'] }).puntaje,
  0,
  'las palabras correctas en otro orden no aprueban',
)

describir('Lectura y gramática')

const lecturaSinExplicacion = ejercicio('lectura', {
  preguntas: [
    { id: 'p1', opciones: ['a', 'b'], indiceCorrecto: 0 },
    { id: 'p2', opciones: ['a', 'b'], indiceCorrecto: 1 },
  ],
})

const lecturaCorrecta = corregirEjercicio(lecturaSinExplicacion, {
  tipo: 'test',
  respuestas: [
    { preguntaId: 'p1', respuesta: 'a' },
    { preguntaId: 'p2', respuesta: 'b' },
  ],
})

comprobarIgual(lecturaCorrecta.puntaje, 100, 'la lectura con todo correcto puntúa 100')
comprobarIgual(
  lecturaCorrecta.explicacion,
  '2 de 2 respuestas correctas.',
  'sin explicaciones por pregunta la lectura resume los aciertos',
)

const lecturaIncompleta = corregirEjercicio(lecturaSinExplicacion, {
  tipo: 'test',
  respuestas: [{ preguntaId: 'p1', respuesta: 'a' }],
})

comprobarIgual(lecturaIncompleta.puntaje, 50, 'una pregunta sin responder cuenta como fallada')

const gramaticaVacia = corregirEjercicio(ejercicio('gramatica', { preguntas: [] }), {
  tipo: 'test',
  respuestas: [],
})

comprobarIgual(gramaticaVacia.puntaje, 0, 'una gramática sin preguntas puntúa 0')
comprobarIgual(
  gramaticaVacia.explicacion,
  '0 de 0 respuestas correctas.',
  'una gramática sin preguntas no divide por cero',
)

describir('Verdadero o falso')

const sinExplicaciones = ejercicio('true-false', {
  afirmaciones: [
    { id: 'a1', verdadero: true },
    { id: 'a2', verdadero: false },
  ],
})

const todasBien = corregirEjercicio(sinExplicaciones, {
  tipo: 'verdadero-falso',
  respuestas: [
    { id: 'a1', valor: true },
    { id: 'a2', valor: false },
  ],
})

comprobarIgual(todasBien.puntaje, 100, 'verdadero o falso con todo correcto puntúa 100')
comprobarIgual(
  todasBien.explicacion,
  '2 de 2 afirmaciones correctas.',
  'sin explicaciones el mensaje resume los aciertos',
)

const conExplicaciones = ejercicio('true-false', {
  afirmaciones: [
    { id: 'a1', verdadero: true, explicacion: 'f1' },
    { id: 'a2', verdadero: false, explicacion: 'f2' },
  ],
})

comprobarIgual(
  corregirEjercicio(conExplicaciones, {
    tipo: 'verdadero-falso',
    respuestas: [
      { id: 'a1', valor: false },
      { id: 'a2', valor: true },
    ],
  }).explicacion,
  'f1 f2',
  'las afirmaciones falladas unen sus explicaciones',
)

const vacio = corregirEjercicio(ejercicio('true-false', { afirmaciones: [] }), {
  tipo: 'verdadero-falso',
  respuestas: [],
})

comprobarIgual(vacio.puntaje, 0, 'verdadero o falso sin afirmaciones puntúa 0')
comprobarIgual(
  vacio.explicacion,
  '0 de 0 afirmaciones correctas.',
  'verdadero o falso sin afirmaciones no divide por cero',
)

describir('Test mixto')

const elegirSinRespuesta = ejercicio('test-mixto', {
  preguntas: [{ id: 'q1', tipo: 'elegir', respuesta: '' }],
})

comprobarIgual(
  corregirEjercicio(elegirSinRespuesta, {
    tipo: 'test',
    respuestas: [{ preguntaId: 'q1', respuesta: '' }],
  }).puntaje,
  0,
  'una pregunta de elegir sin respuesta esperada nunca acierta',
)

const mixtoVacio = corregirEjercicio(ejercicio('test-mixto', { preguntas: [] }), {
  tipo: 'test',
  respuestas: [],
})

comprobarIgual(mixtoVacio.puntaje, 0, 'un test mixto sin preguntas puntúa 0')
comprobarIgual(
  mixtoVacio.explicacion,
  '0 de 0 respuestas correctas.',
  'un test mixto sin preguntas no divide por cero',
)
