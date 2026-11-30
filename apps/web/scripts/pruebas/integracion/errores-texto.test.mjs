// Del resultado del reto a la bandeja de texto libre: qué frases quedan
// pendientes y cómo se acumulan los envíos repetidos.

import { construirFilasErrorTexto } from '../../../lib/errores-texto-normalizacion.ts'
import { esquemaResultadoRetoIa } from '../../../lib/ia/esquemas.ts'
import { normalizarResultadoReto } from '../../../lib/reto-normalizacion.ts'
import { comprobarIgual, describir } from '../apoyo.mjs'

describir('Errores de texto libre a partir del resultado del reto')

const oraciones = ['저는 학생이에요', '학교에 가요', '밥을 먹어요', '친구를 만나요', '책을 읽어요']

const resultado = esquemaResultadoRetoIa.parse(
  normalizarResultadoReto({
    resultados: [
      { oracion: 0, correct: true, feedback: 'Bien' },
      { oracion: 1, correct: false, feedback: 'Falta la partícula' },
      { oracion: 2, correct: false, feedback: 'Revisa la terminación' },
      { oracion: 3, correct: true, feedback: 'Bien' },
      { oracion: 4, correct: true, feedback: 'Bien' },
    ],
    resumen: 'Buen intento',
    puntaje: 80,
  }),
)

const guardadas = oraciones.map((texto, posicion) => {
  const fila = resultado.oraciones.find((oracion) => oracion.indice === posicion + 1)

  return { texto, correcto: fila?.correcto ?? false }
})

comprobarIgual(
  construirFilasErrorTexto(guardadas),
  [
    { texto: '학교에 가요', veces: 1 },
    { texto: '밥을 먹어요', veces: 1 },
  ],
  'solo las respuestas que la IA marcó como incorrectas quedan pendientes',
)

const segundoEnvio = construirFilasErrorTexto([...guardadas, ...guardadas])

comprobarIgual(
  segundoEnvio,
  [
    { texto: '학교에 가요', veces: 2 },
    { texto: '밥을 먹어요', veces: 2 },
  ],
  'reenviar el reto con las mismas fallas suma veces en la misma fila',
)
