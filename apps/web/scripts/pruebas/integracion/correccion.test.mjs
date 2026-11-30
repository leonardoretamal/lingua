// Contrato de corrección: solicitud, normalización tolerante y resultado.

import {
  esquemaResultadoCorreccionIa,
  esquemaResultadoTestIa,
  esquemaSolicitudCorreccion,
  esquemaSolicitudRefutacion,
} from '../../../lib/ia/esquemas.ts'
import { normalizarResultadoCorreccion } from '../../../lib/ia/normalizacion.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Solicitud de corrección')

const respuestaRealista = {
  modo: 'respuesta',
  tipo: 'completar-hueco',
  consigna: 'Completa el saludo formal',
  objetivo: '안녕하세요',
  alternativas: ['안녕'],
  regla: 'Saludo formal en -습니다',
  respuesta: '안녕하세요',
}

comprobar(
  esquemaSolicitudCorreccion.safeParse(respuestaRealista).success,
  'una solicitud de respuesta realista pasa el contrato',
)

const respuestaEnElLimite = {
  modo: 'respuesta',
  tipo: 'escribir-coreano',
  consigna: 'a'.repeat(1000),
  objetivo: 'b'.repeat(1000),
  alternativas: Array.from({ length: 10 }, () => 'c'.repeat(500)),
  regla: 'd'.repeat(500),
  respuesta: 'e'.repeat(1000),
}

comprobar(
  esquemaSolicitudCorreccion.safeParse(respuestaEnElLimite).success,
  'los topes de texto y de alternativas se aceptan justo en el límite',
)

const testEnElLimite = {
  modo: 'test',
  preguntas: Array.from({ length: 40 }, (_, indice) => ({
    id: `q${indice + 1}`,
    enunciado: 'Elige la opción correcta',
    respuesta: '가',
  })),
}

comprobar(
  esquemaSolicitudCorreccion.safeParse(testEnElLimite).success,
  'un test con 40 preguntas y sin respuesta esperada pasa el contrato',
)

comprobar(
  !esquemaSolicitudCorreccion.safeParse({ ...respuestaRealista, consigna: '' }).success,
  'una consigna vacía se rechaza',
)
comprobar(
  !esquemaSolicitudCorreccion.safeParse({ ...respuestaRealista, tipo: 'conversacion' }).success,
  'un tipo que no es corregible se rechaza',
)
comprobar(
  !esquemaSolicitudCorreccion.safeParse({ ...respuestaRealista, respuesta: 'a'.repeat(1001) })
    .success,
  'una respuesta de más de 1000 caracteres se rechaza',
)
comprobar(
  !esquemaSolicitudCorreccion.safeParse({
    ...respuestaRealista,
    alternativas: Array.from({ length: 11 }, () => 'a'),
  }).success,
  'más de 10 alternativas se rechaza',
)
comprobar(
  !esquemaSolicitudCorreccion.safeParse({ modo: 'test', preguntas: [] }).success,
  'un test sin preguntas se rechaza',
)

describir('Solicitud de refutación')

const refutacion = {
  tipo: 'dictado',
  consigna: 'Escribe lo que escuchas',
  objetivo: '우유',
  respuesta: '우유',
  justificacion: 'Lo pronuncié igual y el reconocimiento falló',
  resultadoPrevio: {
    isCorrect: false,
    score: 40,
    feedback: 'Se entendió a medias',
    correction: '우유',
  },
}

comprobar(
  esquemaSolicitudRefutacion.safeParse(refutacion).success,
  'una refutación de voz realista pasa el contrato',
)
comprobar(
  !esquemaSolicitudRefutacion.safeParse({ ...refutacion, justificacion: '' }).success,
  'una refutación sin justificación se rechaza',
)
comprobar(
  !esquemaSolicitudRefutacion.safeParse({
    ...refutacion,
    resultadoPrevio: { ...refutacion.resultadoPrevio, score: 101 },
  }).success,
  'un resultado previo con puntaje mayor a 100 se rechaza',
)

describir('Corrección normalizada y validada')

const correccionRealista = normalizarResultadoCorreccion(
  '{"score":"85","feedback":"Bien, revisa la terminación","correction":"먹어요"}',
)
const correccionParseada = esquemaResultadoCorreccionIa.safeParse(correccionRealista)

comprobar(correccionParseada.success, 'la corrección normalizada pasa el contrato de resultado')
comprobarIgual(
  correccionParseada.success ? correccionParseada.data.score : null,
  85,
  'el puntaje de texto llega como número al contrato',
)

const correccionLimite = normalizarResultadoCorreccion({ score: 0, feedback: 'Sin aciertos' })

comprobar(
  esquemaResultadoCorreccionIa.safeParse(correccionLimite).success,
  'una corrección con puntaje 0 y corrección vacía es un resultado válido',
)

comprobar(
  !esquemaResultadoCorreccionIa.safeParse({
    isCorrect: true,
    score: 101,
    feedback: 'x',
    correction: '',
  }).success,
  'un resultado con puntaje mayor a 100 se rechaza',
)
comprobar(
  !esquemaResultadoCorreccionIa.safeParse({
    isCorrect: true,
    score: 80,
    feedback: '',
    correction: '',
  }).success,
  'un resultado sin feedback se rechaza',
)

describir('Resultado de un test corregido')

comprobar(
  esquemaResultadoTestIa.safeParse({
    puntaje: 80,
    resumen: 'Cuatro de cinco',
    preguntas: [{ id: 'q1', correcto: true, puntaje: 100, feedback: 'Correcta' }],
  }).success,
  'un resultado de test realista pasa el contrato',
)
comprobar(
  !esquemaResultadoTestIa.safeParse({
    puntaje: 80,
    resumen: '',
    preguntas: [],
  }).success,
  'un resultado de test sin resumen se rechaza',
)
