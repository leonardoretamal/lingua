// Preguntas deterministas y puntuación de la práctica profunda de gramática.

import {
  MAXIMO_PREGUNTAS_PROFUNDAS,
  PUNTAJE_MINIMO_PARA_XP,
  construirPreguntasProfundas,
  publicarPreguntasProfundas,
  puntuarPreguntasProfundas,
  respuestasExactas,
} from '../../../lib/gramatica-profunda-preguntas.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const ejemplosBase = [
  {
    coreano: '사과 두 개 주세요.',
    romanizacion: 'sagwa du gae juseyo.',
    traduccion: 'Deme dos manzanas.',
  },
  {
    coreano: '지금 두 시예요.',
    romanizacion: 'jigeum du siyeyo.',
    traduccion: 'Son las dos.',
  },
  {
    coreano: '삼십 분 걸려요.',
    romanizacion: 'samsip bun geollyeoyo.',
    traduccion: 'Tarda treinta minutos.',
  },
  {
    coreano: '오천 원이에요.',
    romanizacion: 'ocheon wonieyo.',
    traduccion: 'Son cinco mil wones.',
  },
]

const ejemplosAvanzados = [
  {
    coreano: '사과 세 개 주세요.',
    romanizacion: 'sagwa se gae juseyo.',
    traduccion: 'Deme tres manzanas.',
  },
  {
    coreano: '이십오 분 걸려요.',
    romanizacion: 'isibo bun geollyeoyo.',
    traduccion: 'Tarda veinticinco minutos.',
  },
  {
    coreano: '만 원이에요.',
    romanizacion: 'man wonieyo.',
    traduccion: 'Son diez mil wones.',
  },
]

const regla = { ejemplos: ejemplosBase, ejemplosAvanzados }

describir('Generador determinista de preguntas profundas')

comprobarIgual(MAXIMO_PREGUNTAS_PROFUNDAS, 5, 'se piden como máximo 5 preguntas')
comprobarIgual(PUNTAJE_MINIMO_PARA_XP, 60, 'el umbral para ganar XP es 60')

const preguntas = construirPreguntasProfundas(regla)
comprobarIgual(preguntas.length, 3, 'se arma una pregunta por ejemplo avanzado')
comprobarIgual(
  preguntas,
  construirPreguntasProfundas(regla),
  'el mismo ejemplo produce siempre las mismas preguntas y el mismo orden',
)
comprobarIgual(
  preguntas.map((pregunta) => pregunta.id),
  ['pregunta-1', 'pregunta-2', 'pregunta-3'],
  'los identificadores de pregunta son estables',
)
comprobarIgual(
  preguntas.map((pregunta) => pregunta.coreano),
  ejemplosAvanzados.map((ejemplo) => ejemplo.coreano),
  'las preguntas usan los ejemplos avanzados en su orden',
)

for (const [indice, pregunta] of preguntas.entries()) {
  const avanzado = ejemplosAvanzados[indice]
  comprobarIgual(pregunta.opciones.length, 4, `la pregunta ${indice + 1} ofrece 4 opciones`)
  comprobarIgual(
    new Set(pregunta.opciones).size,
    pregunta.opciones.length,
    `la pregunta ${indice + 1} no repite opciones`,
  )
  comprobar(
    pregunta.opciones.includes(avanzado.traduccion),
    `la pregunta ${indice + 1} incluye la traducción correcta`,
  )
  comprobarIgual(
    pregunta.opciones[pregunta.indiceCorrecto],
    avanzado.traduccion,
    `la pregunta ${indice + 1} apunta al índice de su traducción correcta`,
  )
  comprobar(
    pregunta.explicacion.includes(avanzado.coreano) &&
      pregunta.explicacion.includes(avanzado.traduccion),
    `la pregunta ${indice + 1} explica la respuesta con el ejemplo`,
  )
}

const reglaExtensa = {
  ejemplos: ejemplosBase,
  ejemplosAvanzados: Array.from({ length: 7 }, (_, indice) => ({
    coreano: `예문 ${indice + 1}`,
    romanizacion: `yemun ${indice + 1}`,
    traduccion: `Traducción avanzada ${indice + 1}`,
  })),
}
comprobarIgual(
  construirPreguntasProfundas(reglaExtensa).length,
  5,
  'con más de 5 ejemplos avanzados se corta en 5 preguntas',
)

const reglaCorta = {
  ejemplos: [ejemplosBase[0]],
  ejemplosAvanzados: [ejemplosAvanzados[0]],
}
const preguntasCortas = construirPreguntasProfundas(reglaCorta)
comprobarIgual(
  preguntasCortas[0]?.opciones.length,
  2,
  'con solo dos traducciones únicas se ofrecen las dos opciones disponibles',
)

const reglaSinAvanzados = { ejemplos: ejemplosBase }
comprobarIgual(
  construirPreguntasProfundas(reglaSinAvanzados),
  [],
  'sin ejemplos avanzados no hay preguntas',
)

const reglaSinOpciones = {
  ejemplos: [{ ...ejemplosBase[0], traduccion: 'La misma traducción.' }],
  ejemplosAvanzados: [{ ...ejemplosAvanzados[0], traduccion: 'La misma traducción.' }],
}
comprobarIgual(
  construirPreguntasProfundas(reglaSinOpciones),
  [],
  'con una sola traducción única no se alcanza el mínimo de dos opciones',
)

describir('Validación exacta de respuestas')

const respuestasCorrectas = preguntas.map((pregunta) => ({
  preguntaId: pregunta.id,
  indice: pregunta.indiceCorrecto,
}))

comprobar(
  respuestasExactas(preguntas, respuestasCorrectas),
  'el conjunto exacto de respuestas es válido',
)
comprobar(
  !respuestasExactas(preguntas, respuestasCorrectas.slice(0, 2)),
  'faltar una respuesta invalida el envío',
)
comprobar(
  !respuestasExactas(preguntas, [...respuestasCorrectas, respuestasCorrectas[0]]),
  'sobrar o duplicar una respuesta invalida el envío',
)
comprobar(
  !respuestasExactas(preguntas, [
    respuestasCorrectas[0],
    respuestasCorrectas[1],
    { preguntaId: 'pregunta-ajena', indice: 0 },
  ]),
  'una pregunta ajena invalida el envío',
)
comprobar(
  !respuestasExactas(preguntas, [
    respuestasCorrectas[0],
    respuestasCorrectas[1],
    { preguntaId: 'pregunta-3', indice: 9 },
  ]),
  'un índice fuera de las opciones invalida el envío',
)

describir('Puntuación de la práctica profunda')

const todasCorrectas = puntuarPreguntasProfundas(preguntas, respuestasCorrectas)
comprobarIgual(todasCorrectas.puntaje, 100, 'responder todo bien da 100')
comprobarIgual(todasCorrectas.correctas, 3, 'se cuentan las tres respuestas correctas')
comprobarIgual(todasCorrectas.total, 3, 'el total refleja las preguntas armadas')
comprobar(
  todasCorrectas.detalle.every(
    (item) =>
      item.correcta &&
      item.elegida === item.traduccion &&
      item.explicacion.length > 0 &&
      item.coreano.length > 0,
  ),
  'el detalle marca cada acierto con su traducción y explicación',
)

const respuestaErrada = preguntas[1].indiceCorrecto === 0 ? 1 : 0
const parciales = puntuarPreguntasProfundas(preguntas, [
  respuestasCorrectas[0],
  { preguntaId: 'pregunta-2', indice: respuestaErrada },
  respuestasCorrectas[2],
])
comprobarIgual(parciales.correctas, 2, 'dos aciertos de tres se cuentan bien')
comprobarIgual(parciales.puntaje, 67, 'dos aciertos de tres redondean a 67')
comprobarIgual(
  parciales.detalle[1]?.correcta,
  false,
  'la respuesta equivocada queda marcada como incorrecta',
)
comprobarIgual(
  parciales.detalle[1]?.elegida,
  preguntas[1].opciones[respuestaErrada],
  'el detalle conserva la opción elegida',
)
comprobarIgual(
  parciales.detalle[1]?.traduccion,
  preguntas[1].opciones[preguntas[1].indiceCorrecto],
  'el detalle muestra la traducción correcta',
)

const conDesconocida = puntuarPreguntasProfundas(preguntas, [
  { preguntaId: 'pregunta-ajena', indice: 0 },
])
comprobarIgual(conDesconocida.puntaje, 0, 'las respuestas ajenas no suman aciertos')
comprobar(
  conDesconocida.detalle.every((item) => !item.correcta && item.elegida === null),
  'las preguntas sin respuesta quedan incorrectas y sin opción elegida',
)

describir('Preguntas públicas sin clave')

const publicas = publicarPreguntasProfundas(preguntas)
comprobarIgual(
  publicas.map((pregunta) => Object.keys(pregunta).sort()),
  preguntas.map(() => ['coreano', 'id', 'opciones', 'romanizacion']),
  'la versión pública solo expone id, coreano, romanización y opciones',
)
comprobar(
  publicas.every((pregunta) => {
    const json = JSON.stringify(pregunta)
    return !json.includes('indiceCorrecto') && !json.includes('explicacion')
  }),
  'las preguntas enviadas al cliente no incluyen el índice correcto ni la explicación',
)
comprobarIgual(
  publicas.map((pregunta) => pregunta.opciones),
  preguntas.map((pregunta) => pregunta.opciones),
  'las opciones de la versión pública conservan el orden de la evaluación en servidor',
)
